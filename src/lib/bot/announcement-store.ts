import { advanceVersions } from "@/lib/advance-server";
import { heroesBySlug } from "@/lib/data";
import { db } from "@/lib/db";
import { tournaments, type Tournament } from "@/lib/esports";
import { expired } from "@/lib/esports-live/plan";
import { eventMonths, patchEvents } from "@/lib/events-server";
import { recentPatches } from "@/lib/patch-tracking";
import { releasedSkins } from "@/lib/skin-catalog-server";
import { dayUtc } from "@/lib/quiz";
import { Prisma } from "@/generated/prisma/client";
import { announcedEventIds, gameEvents } from "./event-posts";
import { detect, pendingTargets, plan, PENDING_DAYS, type GuildTarget, type Sources } from "./announcements";
import { ANNOUNCEMENT_TYPES, BOT_UPDATES, DAILY_CHANNEL_FIELDS, type AnnouncementType } from "./kinds";
import { BOT_UPDATE_NOTES } from "./updates";

/**
 * Announcements against the database: the sources read from the site's data
 * files, the idempotent recording, and the pending list the bot delivers.
 */

export function announcementSources(list: Tournament[] = tournaments): Sources {
  return {
    patches: recentPatches.map((p) => ({
      version: p.version,
      title: p.title,
      date: p.date ?? null,
      balance: p.balance,
      // A hero adjusted in several sections of the notes appears once.
      heroes: [...new Set(p.adjustments.flatMap((a) => (a.slug ? [a.slug] : [])))],
    })),
    skins: releasedSkins().map((s) => ({
      hero: s.hero,
      heroName: heroesBySlug.get(s.hero)?.name ?? s.hero,
      id: s.id,
      name: s.name,
      release: s.release,
      image: s.image,
      anchor: s.anchor,
    })),
    events: gameEvents({
      months: eventMonths().map((m) => ({ month: m.month, starlight: m.starlight, collector: m.collector, event: m.others.event })),
      patchEvents: patchEvents(),
      heroName: (slug) => heroesBySlug.get(slug)?.name ?? slug,
    }),
    eventMonths: eventMonths().map((m) => m.month),
    advance: advanceVersions("en").map((v) => ({ version: v.version, title: v.title, date: v.date })),
    updates: BOT_UPDATE_NOTES,
    tournaments: list.map((t) => ({
      slug: t.slug,
      name: t.name,
      champion: t.champion,
      endDate: t.endDate,
      lastMatch: t.lastMatch,
    })),
  };
}

/** Events posted this recently are not posted again; older ones are past their grace days anyway. */
const EVENT_MEMORY_DAYS = 30;

/**
 * Records the announcements found in the data. Safe to run at every start
 * and as often as wanted: (type, key) is unique and existing pairs are
 * skipped. Returns how many new, deliverable announcements were created.
 * `list`: the tournaments, the live esports reads included when they are
 * known (`src/lib/esports-live/`), so a champion is announced the hour it is
 * crowned rather than after the next data sync.
 */
export async function recordAnnouncements(now = new Date(), list: Tournament[] = tournaments): Promise<number> {
  const sources = announcementSources(list);
  // An event is posted once: those already in an `events` post are left out.
  const posted = await db().announcement.findMany({
    where: { type: "events", createdAt: { gte: new Date(now.getTime() - EVENT_MEMORY_DAYS * 86_400_000) } },
    select: { payload: true },
  });
  const announced = announcedEventIds(posted.map((p) => p.payload));
  const candidates = detect({ ...sources, events: sources.events.filter((e) => !announced.has(e.id)) }, dayUtc(now));
  const known = await db().announcement.findMany({ distinct: ["type"], select: { type: true } });
  const rows = plan(candidates, new Set(known.map((k) => k.type)));
  if (!rows.length) return 0;
  const before = await db().announcement.count({ where: { silent: false } });
  await db().announcement.createMany({
    data: rows.map((r) => ({ type: r.type, key: r.key, payload: r.payload as Prisma.InputJsonValue, silent: r.silent })),
    skipDuplicates: true,
  });
  const after = await db().announcement.count({ where: { silent: false } });
  return after - before;
}

/** Settings columns `pendingTargets` reads: channel, role and failing flag of each type. */
const TARGET_COLUMNS = Object.fromEntries(
  [
    ...ANNOUNCEMENT_TYPES.flatMap((t) => [`${t}ChannelId`, `${t}RoleId`, `${t}Failing`]),
    ...DAILY_CHANNEL_FIELDS,
    "botUpdatesOff",
    "botUpdatesChannelId",
  ].map((c) => [c, true]),
) as Prisma.GuildSettingsSelect;

/**
 * What `GET /api/bot/announcements/pending` answers.
 *
 * Only the servers that can receive one of these announcements are read:
 * present, already there when the newest one was made, and with a working
 * channel for at least one of their types (a bot update needs no channel:
 * every server but those that turned it off); only the columns the targets
 * need. The recorded deliveries are read for those servers only.
 */
export async function pendingAnnouncements(now = new Date()) {
  const since = new Date(now.getTime() - PENDING_DAYS * 86_400_000);
  const announcements = (
    await db().announcement.findMany({
      where: { silent: false, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: { id: true, type: true, key: true, payload: true, createdAt: true },
    })
  ).filter((a) => !expired(a.payload, now)); // A match reminder once the match started: never posted.
  if (!announcements.length) return [];
  const types = [...new Set(announcements.map((a) => a.type))].filter((t): t is AnnouncementType =>
    (ANNOUNCEMENT_TYPES as readonly string[]).includes(t),
  );
  const update = announcements.some((a) => a.type === BOT_UPDATES);
  if (!types.length && !update) return [];
  const newest = announcements[announcements.length - 1].createdAt;
  const guilds = await db().guild.findMany({
    where: {
      leftAt: null,
      joinedAt: { lte: newest },
      OR: [
        ...(types.length
          ? [{ settings: { is: { OR: types.map((t) => ({ [`${t}ChannelId`]: { not: null }, [`${t}Failing`]: false })) } } }]
          : []),
        ...(update ? [{ settings: { is: null } }, { settings: { is: { botUpdatesOff: false } } }] : []),
      ],
    },
    select: { id: true, locale: true, joinedAt: true, settings: { select: TARGET_COLUMNS } },
  });
  if (!guilds.length) return [];
  const deliveries = await db().delivery.findMany({
    where: { announcementId: { in: announcements.map((a) => a.id) }, guildId: { in: guilds.map((g) => g.id) } },
    select: { announcementId: true, guildId: true },
  });
  const delivered = new Set(deliveries.map((d) => `${d.announcementId}|${d.guildId}`));
  return pendingTargets(
    announcements,
    guilds.map((g) => ({ guildId: g.id, locale: g.locale, joinedAt: g.joinedAt, settings: (g.settings ?? {}) as GuildTarget["settings"] })),
    delivered,
  ).map(({ announcement: a, targets }) => ({
    id: a.id,
    type: a.type,
    key: a.key,
    payload: a.payload,
    createdAt: a.createdAt.toISOString(),
    targets,
  }));
}
