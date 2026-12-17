import { compareVersions } from "@/lib/patch-version";
import { eventCandidates, type GameEvent } from "./event-posts";
import { ANNOUNCEMENT_TYPES, BOT_UPDATES, DAILY_CHANNEL_FIELDS, type PostType } from "./kinds";
import type { BotUpdate } from "./updates";

/**
 * A candidate is identified by (type, key), so detection is idempotent. A type's first candidates on a fresh
 * database are recorded `silent`: a server never gets a weeks-old patch on the day the bot is deployed.
 */

export interface Candidate {
  type: PostType;
  key: string;
  payload: Record<string, unknown>;
}

export interface Sources {
  patches: { version: string; title: string; date: string | null; balance: Record<string, number>; heroes: string[] }[];
  skins: { hero: string; heroName: string; id: string; name: string; release: string | null; image: string | null; anchor: string }[];
  events: GameEvent[];
  eventMonths: string[];
  advance: { version: string; title: string; date: string | null }[];
  updates: BotUpdate[];
  tournaments: { slug: string; name: string; champion: string | null; endDate: string | null; lastMatch: string | null }[];
}

export const NEWS_DAYS = 30;
/** A skin wave, not the whole catalogue. */
export const MAX_SKINS = 12;

const day = (iso: string) => iso.slice(0, 10);
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export { compareVersions };

export function detect(sources: Sources, today: string): Candidate[] {
  const since = shift(today, -NEWS_DAYS);
  const out: Candidate[] = [];

  const patch = sources.patches[0];
  if (patch) {
    out.push({
      type: "patches",
      key: patch.version,
      payload: {
        version: patch.version,
        title: patch.title,
        date: patch.date,
        url: `/patch-notes/${patch.version}`,
        counts: { buff: patch.balance.buff ?? 0, nerf: patch.balance.nerf ?? 0, adjust: patch.balance.adjust ?? 0 },
        heroes: patch.heroes.slice(0, 40),
      },
    });
  }

  // A month-only date counts from its first day for "not after today", its last for "in the window".
  const recent = sources.skins
    .filter((s) => s.release && /^\d{4}-\d{2}(-\d{2})?$/.test(s.release))
    .filter((s) => {
      const first = s.release!.length === 7 ? `${s.release}-01` : s.release!;
      const last = s.release!.length === 7 ? `${s.release}-31` : s.release!;
      return first <= today && last >= since;
    })
    .sort((a, b) => b.release!.localeCompare(a.release!) || a.name.localeCompare(b.name))
    .slice(0, MAX_SKINS);
  for (const s of recent) {
    out.push({
      type: "skins",
      key: `${s.hero}:${s.id || s.name}`.slice(0, 120),
      payload: { hero: s.hero, heroName: s.heroName, name: s.name, release: s.release, image: s.image, url: `/heroes/${s.hero}/skins${s.anchor ? `#${s.anchor}` : ""}` },
    });
  }

  // The StarLight pass of the 1st also stands for the old monthly calendar post.
  out.push(...eventCandidates(sources.events, today, new Set(sources.eventMonths)));

  // Once live, an Advance Server build is a patch.
  const advance = sources.advance[0];
  if (advance && patch && compareVersions(advance.version, patch.version) > 0) {
    out.push({
      type: "advanceServer",
      key: advance.version,
      payload: { version: advance.version, title: advance.title, date: advance.date, url: `/patch-notes/advance-server/${advance.version}` },
    });
  }

  const update = sources.updates[0];
  if (update && update.date >= since) {
    out.push({ type: BOT_UPDATES, key: update.version, payload: { version: update.version, url: update.url, items: update.items } });
  }

  for (const t of sources.tournaments) {
    const ended = t.lastMatch ?? t.endDate;
    if (!t.champion || !ended || day(ended) < since) continue;
    out.push({
      type: "esports",
      key: `${t.slug}:champion`.slice(0, 120),
      payload: { slug: t.slug, name: t.name, status: "finished", winner: t.champion, url: `/esports/${t.slug}` },
    });
  }
  return out;
}

/**
 * Never silent: each bot update is written to be posted, and only the current Advance Server version is ever a
 * candidate.
 */
const NEVER_BASELINE: ReadonlySet<string> = new Set([BOT_UPDATES, "advanceServer"]);

export function plan(candidates: Candidate[], knownTypes: ReadonlySet<string>): (Candidate & { silent: boolean })[] {
  const seen = new Set<string>();
  return candidates.flatMap((c) => {
    const id = `${c.type}|${c.key}`;
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ ...c, silent: !NEVER_BASELINE.has(c.type) && !knownTypes.has(c.type) }];
  });
}

export const PENDING_DAYS = 7;

export interface StoredAnnouncement {
  id: number;
  type: string;
  key: string;
  payload: unknown;
  createdAt: Date;
}

export interface GuildTarget {
  guildId: string;
  joinedAt: Date;
  settings: Record<string, string | null | boolean | number | Date>;
}

export interface Target {
  guildId: string;
  /** Null for a bot update: the bot finds the server's default channel. */
  channelId: string | null;
  fallbackChannelId?: string | null;
  roleId: string | null;
}

const chosenChannel = (settings: GuildTarget["settings"]): string | null => {
  const usable = (id: unknown): id is string => typeof id === "string" && id !== "";
  for (const type of ANNOUNCEMENT_TYPES) {
    const id = settings[`${type}ChannelId`];
    if (usable(id) && settings[`${type}Failing`] !== true) return id;
  }
  return DAILY_CHANNEL_FIELDS.map((field) => settings[field]).find(usable) ?? null;
};

/**
 * A server joined after the announcement does not get it; `limit` caps one answer, the bot asks again after
 * delivering.
 */
export function pendingTargets(
  announcements: StoredAnnouncement[],
  guilds: GuildTarget[],
  delivered: ReadonlySet<string>,
  limit = 500,
): { announcement: StoredAnnouncement; targets: Target[] }[] {
  let left = limit;
  const out: { announcement: StoredAnnouncement; targets: Target[] }[] = [];
  for (const announcement of announcements) {
    if (left <= 0) break;
    const targets: Target[] = [];
    for (const g of guilds) {
      if (left <= 0) break;
      if (announcement.type === BOT_UPDATES) {
        if (g.settings.botUpdatesOff === true || g.joinedAt > announcement.createdAt) continue;
        if (delivered.has(`${announcement.id}|${g.guildId}`)) continue;
        const own = g.settings.botUpdatesChannelId;
        targets.push({
          guildId: g.guildId,
          channelId: typeof own === "string" && own ? own : null,
          fallbackChannelId: chosenChannel(g.settings),
          roleId: null,
        });
        left -= 1;
        continue;
      }
      const channelId = g.settings[`${announcement.type}ChannelId`];
      if (typeof channelId !== "string" || !channelId) continue;
      if (g.settings[`${announcement.type}Failing`] === true) continue;
      if (g.joinedAt > announcement.createdAt) continue;
      if (delivered.has(`${announcement.id}|${g.guildId}`)) continue;
      const roleId = g.settings[`${announcement.type}RoleId`];
      targets.push({ guildId: g.guildId, channelId, roleId: typeof roleId === "string" && roleId ? roleId : null });
      left -= 1;
    }
    if (targets.length) out.push({ announcement, targets });
  }
  return out;
}
