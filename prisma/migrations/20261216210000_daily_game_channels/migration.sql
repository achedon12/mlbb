-- Channels of the daily Pick & Ban, Draft Spy and Exact Gold posts.
-- AlterTable
ALTER TABLE "GuildSettings" ADD COLUMN     "dailyDraftSpyChannelId" VARCHAR(20),
ADD COLUMN     "dailyExactGoldChannelId" VARCHAR(20),
ADD COLUMN     "dailyPickBanChannelId" VARCHAR(20);
