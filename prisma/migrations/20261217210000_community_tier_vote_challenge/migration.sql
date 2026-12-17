-- The official server's monthly community tier list vote and weekly
-- challenge. New tables only: the slot still running the previous release
-- never reads them.
-- CreateTable
CREATE TABLE "CommunityTierMonth" (
    "month" VARCHAR(7) NOT NULL,
    "channelId" VARCHAR(20),
    "messageId" VARCHAR(20),
    "openedAt" TIMESTAMP(3),
    "resultsMessageId" VARCHAR(20),
    "closedAt" TIMESTAMP(3),
    "voters" INTEGER NOT NULL DEFAULT 0,
    "results" JSONB,
    "claimUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityTierMonth_pkey" PRIMARY KEY ("month")
);

-- CreateTable
CREATE TABLE "CommunityTierVote" (
    "month" VARCHAR(7) NOT NULL,
    "discordUserId" VARCHAR(20) NOT NULL,
    "lane" VARCHAR(10) NOT NULL,
    "discordUserName" VARCHAR(64) NOT NULL,
    "heroes" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityTierVote_pkey" PRIMARY KEY ("month","discordUserId","lane")
);

-- CreateTable
CREATE TABLE "WeeklyChallenge" (
    "week" VARCHAR(10) NOT NULL,
    "challengeId" VARCHAR(40),
    "channelId" VARCHAR(20),
    "messageId" VARCHAR(20),
    "threadId" VARCHAR(20),
    "lastMessageId" VARCHAR(20),
    "openedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "winnerId" VARCHAR(20),
    "winnerMessageId" VARCHAR(20),
    "winnerVotes" INTEGER,
    "roleId" VARCHAR(20),
    "holderId" VARCHAR(20),
    "claimUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyChallenge_pkey" PRIMARY KEY ("week")
);

-- CreateTable
CREATE TABLE "WeeklyChallengeEntry" (
    "week" VARCHAR(10) NOT NULL,
    "discordUserId" VARCHAR(20) NOT NULL,
    "discordUserName" VARCHAR(64) NOT NULL,
    "messageId" VARCHAR(20) NOT NULL,
    "postedAt" TIMESTAMP(3) NOT NULL,
    "votes" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WeeklyChallengeEntry_pkey" PRIMARY KEY ("week","discordUserId")
);

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyChallengeEntry_messageId_key" ON "WeeklyChallengeEntry"("messageId");
