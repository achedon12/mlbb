-- Activity levels and daily game streak reminders. New tables, new columns
-- with defaults and one index: the slot still running the previous release
-- never reads them.
-- AlterTable
ALTER TABLE "GuildSettings" ADD COLUMN     "levelRoles" JSONB,
ADD COLUMN     "levelUpChannelId" VARCHAR(20),
ADD COLUMN     "levelsOn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "streakRemindersOn" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "CommunityLevel" (
    "guildId" VARCHAR(20) NOT NULL,
    "discordUserId" VARCHAR(20) NOT NULL,
    "milestone" INTEGER NOT NULL DEFAULT 0,
    "claimUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityLevel_pkey" PRIMARY KEY ("guildId","discordUserId")
);

-- CreateTable
CREATE TABLE "LfgCredit" (
    "messageId" VARCHAR(20) NOT NULL,
    "guildId" VARCHAR(20) NOT NULL,
    "authorId" VARCHAR(20) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LfgCredit_pkey" PRIMARY KEY ("messageId")
);

-- CreateTable
CREATE TABLE "StreakReminder" (
    "discordUserId" VARCHAR(20) NOT NULL,
    "optOut" BOOLEAN NOT NULL DEFAULT false,
    "lastDay" VARCHAR(10),
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StreakReminder_pkey" PRIMARY KEY ("discordUserId")
);

-- CreateIndex
CREATE INDEX "DailyResult_discordUserId_day_idx" ON "DailyResult"("discordUserId", "day");

-- CreateIndex
CREATE INDEX "LfgCredit_authorId_idx" ON "LfgCredit"("authorId");

-- CreateIndex
CREATE INDEX "LfgCredit_guildId_idx" ON "LfgCredit"("guildId");
