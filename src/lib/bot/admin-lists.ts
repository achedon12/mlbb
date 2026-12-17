import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { pendingAnnouncements } from "./announcement-store";
import { ANNOUNCEMENT_TYPES, BOT_UPDATES, DAILY_CHANNEL_FIELDS, type PostType } from "./kinds";
import { isSnowflake } from "./public";
import { daysBetween, GUILD_FAILING, limited, pivot } from "./stats";

/**
 * The lists of the bot's admin panel: servers, one server, announcements,
 * failed deliveries. Paged and filtered by the database; what comes from the
 * address is checked here (`serverQuery`, `failureQuery`), and only bound
 * parameters or fixed fragments reach the SQL.
 */

export const PAGE_SIZE = 25;
/** Command use shown per server: the last 30 days, whatever the panel's window. */
export const USE_DAYS = 30;
const DAY_MS = 86_400_000;

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const pageOf = (value: string | string[] | undefined) => {
  const n = Number(one(value));
  return Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : 1;
};
const pick = <T extends string>(value: string | string[] | undefined, allowed: readonly T[], fallback: T): T =>
  allowed.find((a) => a === one(value)) ?? fallback;

// ── Servers ──────────────────────────────────────────────────────────

export const SERVER_SORTS = ["members", "activity", "joined", "name"] as const;
export const SERVER_STATES = ["active", "failing", "left", "all"] as const;
export interface ServerQuery {
  q: string;
  sort: (typeof SERVER_SORTS)[number];
  state: (typeof SERVER_STATES)[number];
  page: number;
}

export const serverQuery = (query: Query): ServerQuery => ({
  q: (one(query.q) ?? "").trim().slice(0, 100),
  sort: pick(query.sort, SERVER_SORTS, "members"),
  state: pick(query.state, SERVER_STATES, "active"),
  page: pageOf(query.page),
});

/** `%` and `_` typed in the search field are letters like any other. */
export const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

const FAILING_SQL = Prisma.sql`COALESCE(${Prisma.join(
  GUILD_FAILING.map((f) => Prisma.raw(`s."${f}"`)),
  " OR ",
)}, false)`;

const ORDER: Record<ServerQuery["sort"], Prisma.Sql> = {
  members: Prisma.sql`g."memberCount" DESC`,
  activity: Prisma.sql`"commands" DESC, g."memberCount" DESC`,
  joined: Prisma.sql`g."joinedAt" DESC`,
  name: Prisma.sql`lower(g."name") ASC`,
};

export interface ServerRow {
  id: string;
  name: string;
  icon: string | null;
  memberCount: number;
  locale: string;
  joinedAt: Date;
  leftAt: Date | null;
  commands: number;
  failing: boolean;
}

export async function listServers(query: ServerQuery, now = new Date()) {
  const where = [
    ...(query.state === "left" ? [Prisma.sql`g."leftAt" IS NOT NULL`] : query.state === "all" ? [] : [Prisma.sql`g."leftAt" IS NULL`]),
    ...(query.state === "failing" ? [FAILING_SQL] : []),
    ...(query.q ? [Prisma.sql`(g."name" ILIKE ${likePattern(query.q)} OR g."id" = ${query.q})`] : []),
  ];
  const filter = where.length ? Prisma.sql`WHERE ${Prisma.join(where, " AND ")}` : Prisma.empty;
  const [{ total }] = await db().$queryRaw<{ total: number }[]>`
    SELECT COUNT(*)::int AS "total" FROM "Guild" g LEFT JOIN "GuildSettings" s ON s."guildId" = g."id" ${filter}`;
  const page = Math.min(query.page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const rows = await db().$queryRaw<ServerRow[]>`
    SELECT g."id", g."name", g."icon", g."memberCount", g."locale", g."joinedAt", g."leftAt",
           COALESCE(c."n", 0)::int AS "commands", ${FAILING_SQL} AS "failing"
    FROM "Guild" g
    LEFT JOIN "GuildSettings" s ON s."guildId" = g."id"
    LEFT JOIN (
      SELECT "guildId", COUNT(*) AS "n" FROM "CommandLog"
      WHERE "createdAt" >= ${new Date(now.getTime() - USE_DAYS * DAY_MS)} AND "guildId" IS NOT NULL GROUP BY 1
    ) c ON c."guildId" = g."id"
    ${filter} ORDER BY ${ORDER[query.sort]}, g."id" ASC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`;
  return { rows, total, page };
}

/** Everything the site knows of one server; null when it never had the bot (or left over 30 days ago). */
export async function serverDetail(id: string, now = new Date()) {
  if (!isSnowflake(id)) return null;
  const guild = await db().guild.findUnique({
    where: { id },
    include: { settings: true, _count: { select: { roleMenus: true, tempVoiceHubs: true } } },
  });
  if (!guild) return null;
  const since = new Date(Math.floor(now.getTime() / DAY_MS) * DAY_MS - (USE_DAYS - 1) * DAY_MS);
  const keys = daysBetween(since, now);
  const [commands, days, games, deliveries] = await limited([
    () => db().$queryRaw<{ command: string; count: number; errors: number; p95: number }[]>`
      SELECT "command", COUNT(*)::int AS "count", (COUNT(*) FILTER (WHERE NOT "ok"))::int AS "errors",
             COALESCE(percentile_disc(0.95) WITHIN GROUP (ORDER BY "durationMs"), 0)::int AS "p95"
      FROM "CommandLog" WHERE "createdAt" >= ${since} AND "guildId" = ${id}
      GROUP BY 1 ORDER BY "count" DESC, 1 ASC LIMIT 10`,
    () => db().$queryRaw<{ key: string; name: string; value: number }[]>`
      SELECT to_char("createdAt", 'YYYY-MM-DD') AS "key", 'commands' AS "name", COUNT(*)::int AS "value"
      FROM "CommandLog" WHERE "createdAt" >= ${since} AND "guildId" = ${id} GROUP BY 1`,
    () => db().$queryRaw<{ game: string; players: number; results: number }[]>`
      SELECT "game", COUNT(DISTINCT "discordUserId")::int AS "players", COUNT(*)::int AS "results"
      FROM "DailyResult" WHERE "guildId" = ${id} AND "day" >= ${keys[0]} GROUP BY 1 ORDER BY 3 DESC`,
    () =>
      db().delivery.findMany({
        where: { guildId: id },
        orderBy: { sentAt: "desc" },
        take: 15,
        select: { status: true, error: true, sentAt: true, announcement: { select: { type: true, key: true } } },
      }),
  ] as const);
  return { guild, commands, days: pivot(days, keys), games, deliveries };
}
export type ServerDetail = NonNullable<Awaited<ReturnType<typeof serverDetail>>>;

// ── Announcements ────────────────────────────────────────────────────

export const POST_TYPES: readonly PostType[] = [...ANNOUNCEMENT_TYPES, BOT_UPDATES];

export interface AnnouncementRow {
  id: number;
  type: string;
  key: string;
  createdAt: Date;
  sent: number;
  forbidden: number;
  failed: number;
  /** Servers it still has to reach: the very list the bot is given. */
  pending: number;
}

/** The last announcements made, with where each one stands. */
export async function listAnnouncements(take = 15, now = new Date()): Promise<AnnouncementRow[]> {
  const rows = await db().$queryRaw<Omit<AnnouncementRow, "pending">[]>`
    SELECT a."id", a."type", a."key", a."createdAt",
           (COUNT(d."guildId") FILTER (WHERE d."status" = 'sent'))::int AS "sent",
           (COUNT(d."guildId") FILTER (WHERE d."status" = 'forbidden'))::int AS "forbidden",
           (COUNT(d."guildId") FILTER (WHERE d."status" = 'failed'))::int AS "failed"
    FROM (SELECT * FROM "Announcement" WHERE NOT "silent" ORDER BY "createdAt" DESC, "id" DESC LIMIT ${take}) a
    LEFT JOIN "Delivery" d ON d."announcementId" = a."id"
    GROUP BY 1, 2, 3, 4 ORDER BY a."createdAt" DESC, a."id" DESC`;
  const pending = new Map((await pendingAnnouncements(now)).map((a) => [a.id, a.targets.length]));
  return rows.map((r) => ({ ...r, pending: pending.get(r.id) ?? 0 }));
}

export const FAILURE_STATES = ["all", "forbidden", "failed"] as const;
export interface FailureQuery {
  status: (typeof FAILURE_STATES)[number];
  type: PostType | "all";
  page: number;
}

export const failureQuery = (query: Query): FailureQuery => ({
  status: pick(query.status, FAILURE_STATES, "all"),
  type: pick(query.type, ["all", ...POST_TYPES], "all"),
  page: pageOf(query.page),
});

export async function listFailures(query: FailureQuery, since: Date) {
  const where = {
    status: query.status === "all" ? { not: "sent" } : query.status,
    sentAt: { gte: since },
    ...(query.type === "all" ? {} : { announcement: { type: query.type } }),
  } satisfies Prisma.DeliveryWhereInput;
  const total = await db().delivery.count({ where });
  const page = Math.min(query.page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const rows = await db().delivery.findMany({
    where,
    orderBy: [{ sentAt: "desc" }, { announcementId: "desc" }, { guildId: "asc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      status: true,
      error: true,
      sentAt: true,
      guild: { select: { id: true, name: true } },
      announcement: { select: { type: true, key: true } },
    },
  });
  return { rows, total, page };
}

// ── What servers turned on ───────────────────────────────────────────

const columnCount = (column: string) => Prisma.raw(`(COUNT(*) FILTER (WHERE s."${column}" IS NOT NULL))::int AS "${column}"`);
const flagCount = (column: string) => Prisma.raw(`(COUNT(*) FILTER (WHERE s."${column}"))::int AS "${column}"`);

/** How many present servers receive each kind of post, and how many of those posts are stopped. */
export async function subscriptions() {
  const [row] = await db().$queryRaw<Record<string, number>[]>`
    SELECT ${Prisma.join([
      ...ANNOUNCEMENT_TYPES.flatMap((t) => [columnCount(`${t}ChannelId`), flagCount(`${t}Failing`)]),
      flagCount("botUpdatesOff"),
    ])}, COUNT(*)::int AS "servers"
    FROM "Guild" g LEFT JOIN "GuildSettings" s ON s."guildId" = g."id" WHERE g."leftAt" IS NULL`;
  return [
    ...ANNOUNCEMENT_TYPES.map((type) => ({ type: type as PostType, servers: row[`${type}ChannelId`], failing: row[`${type}Failing`] })),
    // On unless turned off, and posted in the server's default channel.
    { type: BOT_UPDATES as PostType, servers: row.servers - row.botUpdatesOff, failing: 0 },
  ];
}

export type DailyField = (typeof DAILY_CHANNEL_FIELDS)[number];

/** Which daily games servers post, and at what hour (UTC). */
export async function dailySubscriptions() {
  const [[games], hours] = await limited([
    () => db().$queryRaw<Record<DailyField, number>[]>`
      SELECT ${Prisma.join(DAILY_CHANNEL_FIELDS.map(columnCount))}
      FROM "GuildSettings" s JOIN "Guild" g ON g."id" = s."guildId" WHERE g."leftAt" IS NULL`,
    () =>
      db().guildSettings.groupBy({
        by: ["dailyHourUtc"],
        where: { guild: { leftAt: null }, OR: DAILY_CHANNEL_FIELDS.map((f) => ({ [f]: { not: null } })) },
        _count: { _all: true },
      }),
  ] as const);
  const byHour = new Map(hours.map((h) => [h.dailyHourUtc, h._count._all]));
  return {
    games: DAILY_CHANNEL_FIELDS.map((field) => ({ field, servers: games[field] })),
    hours: Array.from({ length: 24 }, (_, hour) => ({ hour, servers: byHour.get(hour) ?? 0 })),
  };
}
