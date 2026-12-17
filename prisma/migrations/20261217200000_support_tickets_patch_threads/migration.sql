-- Official server only: support tickets (category, staff role, log channel,
-- transcript by direct message) and the patch discussion threads.
ALTER TABLE "GuildSettings" ADD COLUMN     "ticketCategoryId" VARCHAR(20),
ADD COLUMN     "ticketStaffRoleId" VARCHAR(20),
ADD COLUMN     "ticketLogChannelId" VARCHAR(20),
ADD COLUMN     "ticketDmTranscript" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "patchThreadChannelId" VARCHAR(20),
ADD COLUMN     "patchThreadsOff" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "patchThreadVersion" VARCHAR(40);

-- Support tickets, kept across bot restarts and as a record once closed.
-- CreateTable
CREATE TABLE "SupportTicket" (
    "channelId" VARCHAR(20) NOT NULL,
    "guildId" VARCHAR(20) NOT NULL,
    "userId" VARCHAR(20) NOT NULL,
    "category" VARCHAR(16) NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "status" VARCHAR(10) NOT NULL,
    "claimedBy" VARCHAR(20),
    "closedBy" VARCHAR(20),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "deleteAt" TIMESTAMP(3),

    CONSTRAINT "SupportTicket_pkey" PRIMARY KEY ("channelId")
);

-- CreateIndex
CREATE INDEX "SupportTicket_guildId_status_idx" ON "SupportTicket"("guildId", "status");

-- CreateIndex
CREATE INDEX "SupportTicket_guildId_userId_idx" ON "SupportTicket"("guildId", "userId");

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
