import {
  ChannelType,
  PermissionFlagsBits,
  RESTJSONErrorCodes,
  Routes,
  type Client,
  type Guild,
  type GuildMember,
  type RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";
import { COMMANDS, SUPPORT_COMMANDS } from "../commands/index.js";
import type { Config } from "../config.js";
import { lfgMessage } from "../embeds/lfg.js";
import { makeView } from "../embeds/common.js";
import { onboardingMessage } from "../embeds/onboarding.js";
import { resolveLocale } from "../i18n/index.js";
import { log } from "../log.js";
import { LFG_CLICK_MAX, LFG_CLICK_WINDOW_MS, LFG_CREATE_MAX, LFG_CREATE_WINDOW_MS, LfgManager, type EditResult, type LfgCloseReason, type LfgPost } from "../managers/lfg.js";
import { OnboardingRoles, type CreateRoleResult, type OnboardingRoleSpec } from "../managers/onboarding.js";
import { classifyError, errorLabel } from "../managers/poster.js";
import { cleanName, CATEGORY_MAX_CHANNELS, type TempVoiceManager } from "../managers/temp-voice.js";
import { CommunityApi } from "../site/community.js";
import type { SiteClient } from "../site/internal-api.js";
import { MemberRateLimit } from "./role-menus.js";

/**
 * The official server's community features (`/lfg`, the welcome
 * onboarding, `/community`), wired to a shard. All of it exists only when
 * `SUPPORT_GUILD_ID` and the site are configured, and acts in that one
 * server: its commands are registered there alone (never globally), and
 * every interaction or event from another server is ignored.
 *
 * Permissions the bot needs there: Manage Roles (its role above the
 * onboarding roles) to create and give them, Manage Channels on the LFG
 * voice category, and View Channel / Send Messages / Embed Links in the
 * LFG and welcome channels. Missing ones cost a log line and that action,
 * never a crash.
 */

export interface Community {
  guildId: string;
  api: CommunityApi;
  lfg: LfgManager;
  roles: OnboardingRoles;
  /** Members per window: opening posts, clicking their buttons, picking roles. */
  createLimit: MemberRateLimit;
  clickLimit: MemberRateLimit;
  pickLimit: MemberRateLimit;
  /** Creates the group's voice channel; null when it cannot. */
  createVoice(post: LfgPost, name: string): Promise<string | null>;
}

/** Is this interaction or event in the official server, with the features on? */
export const inSupportGuild = (config: Pick<Config, "SUPPORT_GUILD_ID">, guildId: string | null | undefined): boolean =>
  Boolean(config.SUPPORT_GUILD_ID) && guildId === config.SUPPORT_GUILD_ID;

/**
 * The guild commands of the official server: the community ones when the
 * features are on; plus the global list when the developer's test server
 * is that same server (one PUT replaces every guild command there).
 */
export function supportCommandBodies(config: Pick<Config, "SUPPORT_GUILD_ID" | "DEV_GUILD_ID">, enabled: boolean): RESTPostAPIChatInputApplicationCommandsJSONBody[] {
  const dev = config.DEV_GUILD_ID && config.DEV_GUILD_ID === config.SUPPORT_GUILD_ID ? COMMANDS : [];
  return [...dev, ...(enabled ? SUPPORT_COMMANDS : [])].map((c) => c.data());
}

const forbidden = (error: unknown) => classifyError(error) === "forbidden";

/** Can the bot post the bot's embeds in this channel? */
export function canPostIn(guild: Guild, channelId: string | null): boolean {
  if (!channelId) return false;
  const channel = guild.channels.cache.get(channelId);
  const me = guild.members.me;
  if (!channel || !me || (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)) return false;
  const needed = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.SendMessages | PermissionFlagsBits.EmbedLinks;
  return channel.permissionsFor(me)?.has(needed) ?? false;
}

export function createCommunity(client: Client, config: Config, site: SiteClient | null, tempVoice: TempVoiceManager | null): Community | null {
  const guildId = config.SUPPORT_GUILD_ID;
  if (!guildId || !site) return null;
  const api = new CommunityApi(site);
  const viewFor = async () => makeView(resolveLocale(await site.guildLocale(guildId), null), config.SITE_URL, "lfg");

  /** The message of a post, re-rendered over REST (timer, restart). */
  const edit = async (post: LfgPost, closed: LfgCloseReason | null): Promise<EditResult> => {
    const settings = await api.settings(guildId).catch(() => null);
    const body = lfgMessage(await viewFor(), post, closed, { voice: Boolean(settings?.lfgVoiceCategoryId) });
    try {
      await client.rest.patch(Routes.channelMessage(post.channelId, post.messageId), { body: { ...body, allowed_mentions: { parse: [] } } });
      return "ok";
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      if (code === RESTJSONErrorCodes.UnknownMessage || code === RESTJSONErrorCodes.UnknownChannel) return "gone";
      log.warn("lfg message not edited", { error: errorLabel(error) });
      return "failed";
    }
  };

  const lfg = new LfgManager({
    store: { list: (id) => api.lfgList(id), save: (post) => api.lfgSave(post), close: (id, messageId) => api.lfgClose(id, messageId) },
    edit,
  });

  const roles = new OnboardingRoles({
    remembered: async (id) => (await api.settings(id)).onboardingRoles,
    remember: (id, ids) => api.update(id, { onboardingRoles: ids }),
    discord: {
      roles(id) {
        const guild = client.guilds.cache.get(id);
        return guild?.available ? guild.roles.cache.map((r) => ({ id: r.id, name: r.name })) : null;
      },
      async create(id, spec: OnboardingRoleSpec): Promise<CreateRoleResult> {
        const guild = client.guilds.cache.get(id);
        if (!guild?.members.me?.permissions.has(PermissionFlagsBits.ManageRoles)) return { ok: false, reason: "forbidden" };
        try {
          const role = await guild.roles.create({
            name: spec.name,
            permissions: [],
            mentionable: false,
            hoist: false,
            reason: "MLBBDex onboarding roles",
          });
          return { ok: true, id: role.id };
        } catch (error) {
          log.warn("onboarding role not created", { error: errorLabel(error) });
          return { ok: false, reason: forbidden(error) ? "forbidden" : "failed" };
        }
      },
    },
  });

  async function createVoice(post: LfgPost, name: string): Promise<string | null> {
    const guild = client.guilds.cache.get(guildId!);
    const settings = await api.settings(guildId!).catch(() => null);
    const categoryId = settings?.lfgVoiceCategoryId;
    const me = guild?.members.me;
    if (!guild || !me || !categoryId) return null;
    const category = guild.channels.cache.get(categoryId);
    if (category?.type !== ChannelType.GuildCategory) {
      log.warn("lfg voice: the configured category is gone", { guild: guild.id });
      return null;
    }
    const needed = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.ManageChannels | PermissionFlagsBits.Connect;
    if (!category.permissionsFor(me).has(needed)) {
      log.warn("lfg voice: the bot lacks Manage Channels on the category", { guild: guild.id });
      return null;
    }
    if (category.children.cache.size >= CATEGORY_MAX_CHANNELS) return null;
    try {
      // No overwrites given: the channel takes the category's.
      const channel = await guild.channels.create({
        name: [...cleanName(name)].slice(0, 100).join("") || "LFG",
        type: ChannelType.GuildVoice,
        parent: category.id,
        userLimit: post.slots + 1,
        reason: "MLBBDex /lfg voice channel",
      });
      // Watched like a temporary voice channel: deleted once empty, and after a restart.
      tempVoice?.adopt({ guildId: guild.id, channelId: channel.id, hubChannelId: category.id, ownerId: client.user?.id ?? post.authorId });
      return channel.id;
    } catch (error) {
      log.warn("lfg voice channel not created", { error: errorLabel(error) });
      return null;
    }
  }

  return {
    guildId,
    api,
    lfg,
    roles,
    createLimit: new MemberRateLimit(LFG_CREATE_MAX, LFG_CREATE_WINDOW_MS, 5_000),
    clickLimit: new MemberRateLimit(LFG_CLICK_MAX, LFG_CLICK_WINDOW_MS, 5_000),
    pickLimit: new MemberRateLimit(),
    createVoice,
  };
}

/**
 * After the shard is ready, in the shard holding the official server only:
 * its guild commands set (or emptied when the features are off), its open
 * `/lfg` posts restored. Never throws.
 */
export async function startCommunity(client: Client, config: Config, community: Community | null): Promise<void> {
  const guildId = config.SUPPORT_GUILD_ID;
  if (!guildId || !client.guilds.cache.has(guildId)) return;
  try {
    await client.application?.commands.set(supportCommandBodies(config, community !== null), guildId);
    log.info("official server commands registered", { enabled: community !== null });
  } catch (error) {
    log.warn("official server commands not registered", { error: errorLabel(error) });
  }
  await community?.lfg.restore(guildId).catch((error: unknown) => log.warn("lfg restore failed", { error }));
}

/**
 * A member joined the official server: greeted with the onboarding
 * message in the configured channel, or by direct message when that is
 * switched on and no channel is set. Never throws.
 */
export async function welcomeMember(community: Community, member: GuildMember, siteUrl: string, locale: string | null): Promise<void> {
  if (member.user.bot || member.guild.id !== community.guildId) return;
  try {
    const settings = await community.api.settings(member.guild.id);
    const view = makeView(resolveLocale(locale, member.guild.preferredLocale), siteUrl, "onboarding");
    const body = onboardingMessage(view, member.guild.id, { id: member.id, name: member.displayName, guildName: member.guild.name });
    if (settings.onboardingChannelId) {
      if (!canPostIn(member.guild, settings.onboardingChannelId)) {
        log.warn("onboarding: the bot cannot post in the welcome channel", { guild: member.guild.id });
        return;
      }
      await member.client.rest.post(Routes.channelMessages(settings.onboardingChannelId), { body });
      return;
    }
    if (!settings.onboardingDm) return;
    // Members may close their DMs: a refusal is expected, logged quietly.
    const { embeds, components } = body;
    await member
      .send({ embeds, components, allowedMentions: { parse: [] } }).catch((error: unknown) => log.info("onboarding DM refused", { error: errorLabel(error) }));
  } catch (error) {
    log.warn("onboarding welcome failed", { guild: member.guild.id, error: errorLabel(error) });
  }
}
