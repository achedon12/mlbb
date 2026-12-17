import { mkdirSync, writeFileSync } from "node:fs";
import { Client } from "pg";
import { DATA_DIR, serverEnv } from "./env";

/**
 * Global setup: fills the throwaway database (migrated by the server as it
 * starts) and the data folder. Refuses anything but a database on this
 * machine, as it empties the tables first.
 */
const DAY = 86_400_000;

export default async function seed() {
  const url = new URL(serverEnv.DATABASE_URL);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("ADMIN_DATABASE_URL must be a throwaway database on localhost");
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    // The server's start-up chores (announcements recorded at boot) may hold
    // these tables at that very moment: a deadlock is tried again.
    for (let attempt = 1; ; attempt++) {
      try {
        await db.query(
          `TRUNCATE "Guild", "GuildSettings", "Announcement", "Delivery", "CommandLog", "DailyResult", "Vote", "CommunityMember",
           "ForumThread", "ForumPost", "ForumVote", "CommunityReport", "DataReport", "PlayerSync" RESTART IDENTITY CASCADE`,
        );
        break;
      } catch (error) {
        if ((error as { code?: string }).code !== "40P01" || attempt >= 5) throw error;
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
    await db.query(
      `INSERT INTO "Guild" ("id", "name", "memberCount", "locale", "joinedAt", "leftAt", "updatedAt")
       SELECT (100000000000000000 + n)::text,
              CASE WHEN n = 1 THEN 'Land of Dawn, the very long server name that has to wrap on a phone' ELSE 'Server ' || n END,
              n * 137, (ARRAY['fr','en','id','es'])[1 + n % 4], now() - n * interval '1 day',
              CASE WHEN n % 14 = 0 THEN now() - interval '2 days' END, now()
       FROM generate_series(1, 42) n`,
    );
    await db.query(
      `INSERT INTO "GuildSettings" ("guildId", "patchesChannelId", "skinsChannelId", "skinsFailing", "dailyMlbbdleChannelId", "dailyPickBanChannelId", "dailyHourUtc", "updatedAt")
       SELECT (100000000000000000 + n)::text, '300000000000000001', CASE WHEN n % 2 = 0 THEN '300000000000000002' END, n % 10 = 0,
              CASE WHEN n % 3 = 0 THEN '300000000000000001' END, CASE WHEN n % 5 = 0 THEN '300000000000000001' END, 8 + n % 12, now()
       FROM generate_series(1, 30) n`,
    );
    await db.query(
      `INSERT INTO "CommandLog" ("command", "guildId", "locale", "durationMs", "ok", "createdAt")
       SELECT (ARRAY['hero','counter','build','tierlist','patch','quiz','profile'])[1 + n % 7], (100000000000000001 + n % 9)::text,
              (ARRAY['fr','en-US','id'])[1 + n % 3], 80 + n % 400, n % 12 <> 0, now() - (n % 55) * interval '13 hours'
       FROM generate_series(1, 1200) n`,
    );
    await db.query(
      `INSERT INTO "DailyResult" ("guildId", "day", "game", "discordUserId", "discordUserName", "score")
       SELECT (100000000000000001 + n % 5)::text, to_char(now() - (n % 14) * interval '1 day', 'YYYY-MM-DD'),
              (ARRAY['mlbbdle-classic','mlbbdle-skill','quiz'])[1 + n % 3], (200000000000000000 + n)::text, 'secret-player-name', n % 7
       FROM generate_series(1, 300) n`,
    );
    await db.query(
      `INSERT INTO "Announcement" ("type", "key", "payload", "createdAt")
       SELECT (ARRAY['patches','skins','events','botUpdates'])[1 + n % 4], 'key-' || n, '{}', now() - n * interval '20 hours'
       FROM generate_series(1, 12) n`,
    );
    await db.query(
      `INSERT INTO "Delivery" ("announcementId", "guildId", "status", "error", "sentAt")
       SELECT a, (100000000000000000 + g)::text,
              CASE WHEN (a + g) % 11 = 0 THEN 'forbidden' WHEN (a + g) % 17 = 0 THEN 'failed' ELSE 'sent' END,
              CASE WHEN (a + g) % 11 = 0 THEN 'Missing Access' WHEN (a + g) % 17 = 0 THEN 'Unknown Channel' END,
              now() - a * interval '20 hours' + interval '5 minutes'
       FROM generate_series(1, 12) a, generate_series(1, 30) g`,
    );
    await db.query(
      `INSERT INTO "CommunityMember" ("accountId", "name", "firstSeenAt", "provider")
       SELECT 'm' || n, 'secret-member-name', now() - n * interval '15 hours', CASE WHEN n % 3 = 0 THEN 'discord' ELSE 'game' END
       FROM generate_series(1, 120) n`,
    );
    await db.query(
      `INSERT INTO "ForumThread" ("category", "title", "body", "authorId", "authorName", "createdAt")
       SELECT 'help', 'Topic ' || n, 'text', 'm1', 'secret-member-name', now() - n * interval '40 hours' FROM generate_series(1, 30) n`,
    );
    await db.query(
      `INSERT INTO "ForumPost" ("threadId", "body", "authorId", "authorName", "createdAt")
       SELECT 1 + n % 30, 'text', 'm2', 'secret-member-name', now() - n * interval '11 hours' FROM generate_series(1, 90) n`,
    );
    await db.query(
      `INSERT INTO "CommunityReport" ("kind", "targetId", "reporterId", "authorId", "reason", "createdAt")
       VALUES ('thread', 1, 'm3', 'm1', 'spam', now() - interval '3 days'), ('thread', 1, 'm4', 'm1', 'spam', now() - interval '1 day')`,
    );
  } finally {
    await db.end();
  }

  mkdirSync(`${DATA_DIR}/backups`, { recursive: true });
  const stamp = new Date(Date.now() - DAY / 4).toISOString();
  writeFileSync(`${DATA_DIR}/backups/mlbbdex-${stamp.slice(0, 10).replaceAll("-", "")}-${stamp.slice(11, 19).replaceAll(":", "")}.dump`, "x".repeat(4096));
}

