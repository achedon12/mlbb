-- Official server only: the /lfg channel and voice category, the welcome
-- onboarding channel (or direct message) and the self-assignable roles the
-- bot keeps by id.
ALTER TABLE "GuildSettings" ADD COLUMN     "lfgChannelId" VARCHAR(20),
ADD COLUMN     "lfgVoiceCategoryId" VARCHAR(20),
ADD COLUMN     "onboardingChannelId" VARCHAR(20),
ADD COLUMN     "onboardingDm" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "onboardingRoles" JSONB;

-- Open /lfg posts, kept across bot restarts.
-- CreateTable
CREATE TABLE "LfgPost" (
    "messageId" VARCHAR(20) NOT NULL,
    "guildId" VARCHAR(20) NOT NULL,
    "channelId" VARCHAR(20) NOT NULL,
    "authorId" VARCHAR(20) NOT NULL,
    "mode" VARCHAR(16) NOT NULL,
    "rank" VARCHAR(16),
    "lane" VARCHAR(16),
    "slots" INTEGER NOT NULL,
    "note" VARCHAR(120),
    "members" JSONB NOT NULL,
    "voiceChannelId" VARCHAR(20),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LfgPost_pkey" PRIMARY KEY ("messageId")
);

-- CreateIndex
CREATE INDEX "LfgPost_guildId_idx" ON "LfgPost"("guildId");

-- AddForeignKey
ALTER TABLE "LfgPost" ADD CONSTRAINT "LfgPost_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
