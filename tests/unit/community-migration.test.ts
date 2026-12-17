import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OFFICIAL_GUILD_ID } from "@/lib/bot/official";
import { EVENT_CHANNEL_FIELDS } from "@/lib/bot/community";

const sql = readFileSync(join(process.cwd(), "prisma/migrations/20261218120000_community_every_server/migration.sql"), "utf8");

/** The official server's event channels, once environment variables of the bot. */
const SEED = {
  predictionsChannelId: "1583209141634343023",
  tierVoteChannelId: "1583209143123058862",
  weeklyChallengeChannelId: "1583209145249566760",
  weeklyChampionsChannelId: "1583209146860179618",
};

describe("community for every server: migration", () => {
  it("adds the four event channels", () => {
    for (const field of EVENT_CHANNEL_FIELDS) expect(sql).toContain(`ADD COLUMN     "${field}" VARCHAR(20)`);
  });

  it("seeds the official server's channels, each in its own column", () => {
    const insert = sql.slice(sql.indexOf('INSERT INTO "GuildSettings"'));
    const columns = insert.match(/\(([^)]*)\)/)![1]!.split(",").map((c) => c.trim().replaceAll('"', ""));
    const values = insert.match(/SELECT ([^\n]*)/)![1]!.split(",").map((v) => v.trim().replaceAll("'", ""));
    const seeded = Object.fromEntries(columns.map((c, i) => [c, values[i]]));
    expect(seeded).toMatchObject(SEED);
    expect(insert).toContain(`WHERE "id" = '${OFFICIAL_GUILD_ID}'`);
    expect(insert).toContain('ON CONFLICT ("guildId") DO UPDATE');
  });

  it("keeps the official server's posts, predictors and records", () => {
    expect(sql).toMatch(/INSERT INTO "PredictionPost"[\s\S]*FROM "PredictionMatch" WHERE "messageId" IS NOT NULL/);
    expect(sql).toContain(`UPDATE "Prediction" SET "guildId" = '${OFFICIAL_GUILD_ID}' WHERE "guildId" IS NULL`);
    expect(sql).toMatch(/INSERT INTO "CommunityTierPost"[\s\S]*FROM "CommunityTierMonth"/);
    for (const key of ["weekly:", "role:weekly:", "predictions:day:", "predictions:oracle:", "role:oracle:"]) expect(sql).toContain(`'${key}${OFFICIAL_GUILD_ID}`);
    // The challenge rows from before belong to the official server.
    expect(sql).toContain(`"guildId" VARCHAR(20) NOT NULL DEFAULT '${OFFICIAL_GUILD_ID}'`);
  });

  it("turns patch threads off everywhere but the official server", () => {
    expect(sql).toContain(`UPDATE "GuildSettings" SET "patchThreadsOff" = true WHERE "guildId" <> '${OFFICIAL_GUILD_ID}'`);
  });
});
