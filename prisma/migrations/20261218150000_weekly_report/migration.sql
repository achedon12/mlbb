-- The weekly stats report's settings. A new table only: the slot still
-- running the previous release never reads it.

-- CreateTable
CREATE TABLE "WeeklyReport" (
    "id" VARCHAR(16) NOT NULL,
    "webhook" TEXT,
    "webhookTail" VARCHAR(8),
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "lastWeek" VARCHAR(10),
    "lastSentAt" TIMESTAMP(3),
    "lastError" VARCHAR(300),
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyReport_pkey" PRIMARY KEY ("id")
);
