import { RESTJSONErrorCodes, Routes, type REST, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { makeView } from "../embeds/common.js";
import { log } from "../log.js";
import { dayEnd, LEVEL_COLORS, LEVEL_MILESTONES, levelRoleChange, levelRoleName, levelUpPost, playUrl, reminderDay, reminderMessage } from "../community/levels.js";
import { ensureRole, type RoleApi } from "../community/roles.js";
import type { LevelChange, LevelsApi, LevelSync } from "../site/levels.js";
import { errorLabel } from "./poster.js";

/**
 * Activity levels and streak reminders, from the manager process over
 * REST, in every server that turned them on (its settings):
 *
 * - every five minutes the site hands over the members who reached a new
 *   milestone in a server, each claimed first; the bot moves the level role
 *   (created or adopted once per server, remembered by id), marks it done,
 *   then posts the level-up when the server has a channel for it. Done is
 *   recorded before the post: a restart never posts twice;
 * - in the Paris evening, once a day, members with a streak who have not
 *   played yet get one DM, claimed on the site first. Closed DMs are
 *   expected and logged quietly.
 */

const LEVELS_MS = 5 * 60_000;
const REMINDER_TICK_MS = 60_000;
/** Roles are checked again (deleted, renamed) this often per server. */
const ROLES_TTL_MS = 60 * 60_000;
const QUIET_MS = 60 * 60_000;

const code = (error: unknown) => (error as { code?: unknown } | null)?.code;

export interface LevelsDiscord {
  /** A member's roles; null when they are not in the server. */
  member(guildId: string, userId: string): Promise<{ roles: string[] } | null>;
  post(channelId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<void>;
  dm(userId: string, body: RESTPostAPIChannelMessageJSONBody): Promise<void>;
}

export function restLevelsDiscord(rest: REST): LevelsDiscord {
  return {
    async member(guildId, userId) {
      try {
        return (await rest.get(Routes.guildMember(guildId, userId))) as { roles: string[] };
      } catch (error) {
        if (code(error) === RESTJSONErrorCodes.UnknownMember || code(error) === RESTJSONErrorCodes.UnknownUser) return null;
        throw error;
      }
    },
    async post(channelId, body) {
      await rest.post(Routes.channelMessages(channelId), { body });
    },
    async dm(userId, body) {
      const channel = (await rest.post(Routes.userChannels(), { body: { recipient_id: userId } })) as { id: string };
      await rest.post(Routes.channelMessages(channel.id), { body });
    },
  };
}

export interface LevelsDeps {
  api: LevelsApi;
  discord: LevelsDiscord;
  roles: RoleApi;
  ownsChannel: (guildId: string, channelId: string) => Promise<boolean>;
  siteUrl: string;
  /** The bot's own server: its predictions and challenges count as activity there. */
  home: string | null;
  now?: () => number;
}

type LevelGuild = LevelSync["guilds"][number];

export class LevelsManager {
  private levelsTimer: NodeJS.Timeout | null = null;
  private remindTimer: NodeJS.Timeout | null = null;
  private running = { levels: false, reminders: false };
  private readonly rolesChecked = new Map<string, { at: number; roles: Record<string, string> }>();
  private readonly warned = new Map<string, number>();
  /** The game day whose reminders are done. */
  private remindedDay: string | null = null;
  private readonly now: () => number;

  constructor(private readonly deps: LevelsDeps) {
    this.now = deps.now ?? Date.now;
  }

  start(): void {
    if (this.levelsTimer) return;
    this.levelsTimer = setInterval(() => void this.levels(), LEVELS_MS);
    this.levelsTimer.unref();
    this.remindTimer = setInterval(() => void this.reminders(), REMINDER_TICK_MS);
    this.remindTimer.unref();
    void this.levels();
  }

  stop(): void {
    if (this.levelsTimer) clearInterval(this.levelsTimer);
    if (this.remindTimer) clearInterval(this.remindTimer);
    this.levelsTimer = this.remindTimer = null;
  }

  private warn(topic: string, message: string, error?: unknown): void {
    const last = this.warned.get(topic) ?? 0;
    if (this.now() - last < QUIET_MS) return;
    this.warned.set(topic, this.now());
    log.warn(message, error === undefined ? undefined : { error: errorLabel(error) });
  }

  // ─────────────────────────────────────────────────────────────
  // Level-ups
  // ─────────────────────────────────────────────────────────────

  async levels(): Promise<void> {
    if (this.running.levels) return;
    this.running.levels = true;
    try {
      const { guilds, changes } = await this.deps.api.sync(this.deps.home);
      const byId = new Map(guilds.map((g) => [g.guildId, g]));
      for (const change of changes) {
        const guild = byId.get(change.guildId);
        if (guild) await this.levelUp(guild, change);
        else await this.deps.api.release(change.guildId, change.discordUserId).catch(() => undefined);
      }
    } catch (error) {
      this.warn("levels", "levels round failed", error);
    } finally {
      this.running.levels = false;
    }
  }

  private async levelUp(guild: LevelGuild, change: LevelChange): Promise<void> {
    const { api, discord, roles } = this.deps;
    const { guildId, discordUserId: userId, milestone } = change;
    try {
      const member = await discord.member(guildId, userId);
      if (!member) {
        await api.done(guildId, userId, milestone);
        return;
      }
      const ids = await this.levelRoles(guild);
      const move = levelRoleChange(member.roles, ids, milestone);
      const reason = `Level ${change.level}`;
      for (const roleId of move.remove) {
        await roles.remove(guildId, userId, roleId, reason).catch((error: unknown) => this.warn(`role-${guildId}`, "level role not removed", error));
      }
      if (move.add) await roles.add(guildId, userId, move.add, reason).catch((error: unknown) => this.warn(`role-${guildId}`, "level role not given", error));
      await api.done(guildId, userId, milestone);
      log.info("level milestone", { guild: guildId, milestone, announce: change.announce });

      if (!change.announce || !guild.channelId) return;
      if (!(await this.deps.ownsChannel(guildId, guild.channelId).catch(() => false))) {
        this.warn(`channel-${guildId}`, "level-up channel not usable by the bot");
        return;
      }
      const view = makeView(this.deps.siteUrl, "levels");
      const body = levelUpPost(view, userId, change.level, { name: levelRoleName(view, milestone), id: ids[String(milestone)] ?? null });
      await discord.post(guild.channelId, body).catch((error: unknown) => this.warn(`post-${guildId}`, "level-up not posted", error));
    } catch (error) {
      await api.release(guildId, userId).catch(() => undefined);
      this.warn(`levelup-${guildId}`, "level-up failed, tried again later", error);
    }
  }

  /** The server's level roles: remembered by id, else adopted by name, else created; saved when they change. */
  private async levelRoles(guild: LevelGuild): Promise<Record<string, string>> {
    const cached = this.rolesChecked.get(guild.guildId);
    if (cached && this.now() - cached.at < ROLES_TTL_MS) return cached.roles;
    const view = makeView(this.deps.siteUrl, "levels");
    const out: Record<string, string> = {};
    for (const m of LEVEL_MILESTONES) {
      const role = await ensureRole(this.deps.roles, guild.guildId, guild.roles[String(m)] ?? null, { name: levelRoleName(view, m), color: LEVEL_COLORS[m]! }, "Activity levels");
      if (role) out[String(m)] = role.id;
    }
    const changed = LEVEL_MILESTONES.some((m) => out[String(m)] !== guild.roles[String(m)]);
    if (changed && Object.keys(out).length) await this.deps.api.update(guild.guildId, { roles: { ...guild.roles, ...out } });
    this.rolesChecked.set(guild.guildId, { at: this.now(), roles: out });
    return out;
  }

  // ─────────────────────────────────────────────────────────────
  // Streak reminders
  // ─────────────────────────────────────────────────────────────

  async reminders(): Promise<void> {
    const day = reminderDay(this.now());
    if (!day || day === this.remindedDay || this.running.reminders) return;
    this.running.reminders = true;
    const { api, discord } = this.deps;
    try {
      const due = await api.due();
      const view = makeView(this.deps.siteUrl, "streak-reminder");
      let sent = 0;
      for (const r of due) {
        try {
          if (!(await discord.member(r.guildId, r.discordUserId))) continue;
          if (!(await api.claimReminder(r.discordUserId, day))) continue;
          await discord.dm(r.discordUserId, reminderMessage(view, r.streak, dayEnd(this.now()), playUrl(r.guildId, r.channelId)));
          sent++;
        } catch (error) {
          // Closed DMs are the member's choice: nothing to fix.
          if (code(error) === RESTJSONErrorCodes.CannotSendMessagesToThisUser) log.info("streak reminder refused (DMs closed)");
          else this.warn("reminder", "streak reminder not sent", error);
        }
      }
      this.remindedDay = day;
      log.info("streak reminders", { day, due: due.length, sent });
    } catch (error) {
      this.warn("reminders", "streak reminders round failed, tried again next minute", error);
    } finally {
      this.running.reminders = false;
    }
  }
}
