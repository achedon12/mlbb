-- The official server's esports predictions (one row per
-- match and per member's prediction) and the bot's one-off records there
-- (posts, roles). New tables only: the slot still running the previous
-- release never reads them.
-- CreateTable
CREATE TABLE "PredictionMatch" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "key" VARCHAR(300) NOT NULL,
    "teamA" VARCHAR(100) NOT NULL,
    "teamB" VARCHAR(100) NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "bestOf" INTEGER NOT NULL,
    "stage" VARCHAR(120),
    "round" VARCHAR(120),
    "winner" INTEGER,
    "scoreA" INTEGER,
    "scoreB" INTEGER,
    "void" BOOLEAN NOT NULL DEFAULT false,
    "channelId" VARCHAR(20),
    "messageId" VARCHAR(20),
    "postedAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PredictionMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prediction" (
    "matchId" INTEGER NOT NULL,
    "discordUserId" VARCHAR(20) NOT NULL,
    "discordUserName" VARCHAR(64) NOT NULL,
    "pick" INTEGER NOT NULL,
    "scoreA" INTEGER,
    "scoreB" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Prediction_pkey" PRIMARY KEY ("matchId","discordUserId")
);

-- CreateTable
CREATE TABLE "CommunityRecord" (
    "key" VARCHAR(120) NOT NULL,
    "status" VARCHAR(16) NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityRecord_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "PredictionMatch_startsAt_idx" ON "PredictionMatch"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "PredictionMatch_slug_key_key" ON "PredictionMatch"("slug", "key");

-- CreateIndex
CREATE INDEX "Prediction_discordUserId_idx" ON "Prediction"("discordUserId");

-- AddForeignKey
ALTER TABLE "Prediction" ADD CONSTRAINT "Prediction_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "PredictionMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

