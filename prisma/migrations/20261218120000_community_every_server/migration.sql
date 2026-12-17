-- The community features in every server. New columns and tables only, the
-- challenge tables keyed by server (their old rows are the official
-- server's), and the official server (1571086017287561237) seeded with the
-- channels it had in the bot's environment, its posts and records copied
-- under the new per-server keys. The old rows and keys stay: the slot still
-- running the previous release keeps reading them.

-- AlterTable
ALTER TABLE "GuildSettings" ADD COLUMN     "predictionsChannelId" VARCHAR(20),
ADD COLUMN     "tierVoteChannelId" VARCHAR(20),
ADD COLUMN     "weeklyChallengeChannelId" VARCHAR(20),
ADD COLUMN     "weeklyChampionsChannelId" VARCHAR(20),
ALTER COLUMN "patchThreadsOff" SET DEFAULT true;

-- AlterTable
ALTER TABLE "Prediction" ADD COLUMN     "guildId" VARCHAR(20);

-- AlterTable
ALTER TABLE "CommunityRecord" ALTER COLUMN "key" SET DATA TYPE VARCHAR(200);

-- AlterTable
ALTER TABLE "WeeklyChallenge" DROP CONSTRAINT "WeeklyChallenge_pkey",
ADD COLUMN     "guildId" VARCHAR(20) NOT NULL DEFAULT '1571086017287561237',
ADD CONSTRAINT "WeeklyChallenge_pkey" PRIMARY KEY ("guildId", "week");

-- AlterTable
ALTER TABLE "WeeklyChallengeEntry" DROP CONSTRAINT "WeeklyChallengeEntry_pkey",
ADD COLUMN     "guildId" VARCHAR(20) NOT NULL DEFAULT '1571086017287561237',
ADD CONSTRAINT "WeeklyChallengeEntry_pkey" PRIMARY KEY ("guildId", "week", "discordUserId");

-- CreateTable
CREATE TABLE "PredictionPost" (
    "matchId" INTEGER NOT NULL,
    "guildId" VARCHAR(20) NOT NULL,
    "channelId" VARCHAR(20),
    "messageId" VARCHAR(20),
    "postedAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "claimUntil" TIMESTAMP(3),

    CONSTRAINT "PredictionPost_pkey" PRIMARY KEY ("matchId","guildId")
);

-- CreateTable
CREATE TABLE "CommunityTierPost" (
    "month" VARCHAR(7) NOT NULL,
    "guildId" VARCHAR(20) NOT NULL,
    "channelId" VARCHAR(20),
    "messageId" VARCHAR(20),
    "openedAt" TIMESTAMP(3),
    "resultsMessageId" VARCHAR(20),
    "closedAt" TIMESTAMP(3),
    "claimUntil" TIMESTAMP(3),

    CONSTRAINT "CommunityTierPost_pkey" PRIMARY KEY ("month","guildId")
);

-- CreateIndex
CREATE INDEX "PredictionPost_guildId_idx" ON "PredictionPost"("guildId");

-- CreateIndex
CREATE INDEX "Prediction_guildId_idx" ON "Prediction"("guildId");

-- AddForeignKey
ALTER TABLE "PredictionPost" ADD CONSTRAINT "PredictionPost_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "PredictionMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Patch threads become opt-in: only the official server keeps them.
UPDATE "GuildSettings" SET "patchThreadsOff" = true WHERE "guildId" <> '1571086017287561237';

-- The official server's channels, from PREDICTIONS_CHANNEL_ID,
-- TIER_VOTE_CHANNEL_ID, WEEKLY_CHALLENGE_CHANNEL_ID and WEEKLY_CHAMPIONS_CHANNEL_ID.
INSERT INTO "GuildSettings" ("guildId", "predictionsChannelId", "tierVoteChannelId", "weeklyChallengeChannelId", "weeklyChampionsChannelId", "updatedAt")
SELECT "id", '1583209141634343023', '1583209143123058862', '1583209145249566760', '1583209146860179618', CURRENT_TIMESTAMP
FROM "Guild" WHERE "id" = '1571086017287561237'
ON CONFLICT ("guildId") DO UPDATE SET
    "predictionsChannelId" = EXCLUDED."predictionsChannelId",
    "tierVoteChannelId" = EXCLUDED."tierVoteChannelId",
    "weeklyChallengeChannelId" = EXCLUDED."weeklyChallengeChannelId",
    "weeklyChampionsChannelId" = EXCLUDED."weeklyChampionsChannelId",
    "updatedAt" = CURRENT_TIMESTAMP;

-- Its prediction posts, predictors and tier vote posts.
INSERT INTO "PredictionPost" ("matchId", "guildId", "channelId", "messageId", "postedAt", "lockedAt", "resolvedAt")
SELECT "id", '1571086017287561237', "channelId", "messageId", "postedAt", "lockedAt", "resolvedAt"
FROM "PredictionMatch" WHERE "messageId" IS NOT NULL
ON CONFLICT DO NOTHING;

UPDATE "Prediction" SET "guildId" = '1571086017287561237' WHERE "guildId" IS NULL;

INSERT INTO "CommunityTierPost" ("month", "guildId", "channelId", "messageId", "openedAt", "resultsMessageId", "closedAt")
SELECT "month", '1571086017287561237', "channelId", "messageId", "openedAt", "resultsMessageId", "closedAt"
FROM "CommunityTierMonth" WHERE "openedAt" IS NOT NULL
ON CONFLICT DO NOTHING;

-- Its records (leaderboards posted, roles kept by id) under the per-server keys.
INSERT INTO "CommunityRecord" ("key", "status", "data", "updatedAt")
SELECT 'weekly:1571086017287561237:' || substr("key", 8), "status", "data", "updatedAt"
FROM "CommunityRecord" WHERE "status" = 'done' AND "key" ~ '^weekly:\d{4}-\d{2}-\d{2}$'
ON CONFLICT DO NOTHING;

INSERT INTO "CommunityRecord" ("key", "status", "data", "updatedAt")
SELECT 'role:weekly:1571086017287561237', "status", "data", "updatedAt"
FROM "CommunityRecord" WHERE "status" = 'done' AND "key" = 'role:weekly'
ON CONFLICT DO NOTHING;

INSERT INTO "CommunityRecord" ("key", "status", "data", "updatedAt")
SELECT 'predictions:day:1571086017287561237:' || substr("key", 17), "status", "data", "updatedAt"
FROM "CommunityRecord" WHERE "status" = 'done' AND "key" LIKE 'predictions:day:%' AND "key" !~ '^predictions:day:\d{17,20}:'
ON CONFLICT DO NOTHING;

INSERT INTO "CommunityRecord" ("key", "status", "data", "updatedAt")
SELECT 'predictions:oracle:1571086017287561237:' || substr("key", 20), "status", "data", "updatedAt"
FROM "CommunityRecord" WHERE "status" = 'done' AND "key" LIKE 'predictions:oracle:%' AND "key" !~ '^predictions:oracle:\d{17,20}:'
ON CONFLICT DO NOTHING;

INSERT INTO "CommunityRecord" ("key", "status", "data", "updatedAt")
SELECT 'role:oracle:1571086017287561237:' || substr("key", 13), "status", "data", "updatedAt"
FROM "CommunityRecord" WHERE "status" = 'done' AND "key" LIKE 'role:oracle:%' AND "key" !~ '^role:oracle:\d{17,20}:'
ON CONFLICT DO NOTHING;
