-- Live esports data: a running tournament read again by the site between two
-- data syncs. A new table only: the slot still running the previous release
-- never reads it.
-- CreateTable
CREATE TABLE "EsportsLive" (
    "slug" VARCHAR(120) NOT NULL,
    "tournament" JSONB,
    "sourceAt" TIMESTAMP(3),
    "cache" JSONB NOT NULL DEFAULT '{}',
    "announced" JSONB NOT NULL DEFAULT '{}',
    "fetchedAt" TIMESTAMP(3),
    "failures" INTEGER NOT NULL DEFAULT 0,
    "nextFetchAt" TIMESTAMP(3),
    "leaseUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EsportsLive_pkey" PRIMARY KEY ("slug")
);
