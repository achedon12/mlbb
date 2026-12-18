-- Skin reviews: a new table only, which the slot still running the previous
-- release never reads.
-- CreateTable
CREATE TABLE "SkinReview" (
    "id" SERIAL NOT NULL,
    "skinId" VARCHAR(16) NOT NULL,
    "hero" VARCHAR(40) NOT NULL,
    "accountId" VARCHAR(24) NOT NULL,
    "authorName" VARCHAR(40) NOT NULL,
    "rating" SMALLINT NOT NULL,
    "worthIt" BOOLEAN NOT NULL,
    "comment" VARCHAR(280),
    "hiddenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkinReview_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SkinReview_rating_check" CHECK ("rating" BETWEEN 1 AND 5)
);

-- CreateIndex
CREATE UNIQUE INDEX "SkinReview_skinId_accountId_key" ON "SkinReview"("skinId", "accountId");

-- CreateIndex
CREATE INDEX "SkinReview_hero_idx" ON "SkinReview"("hero");

-- CreateIndex
CREATE INDEX "SkinReview_accountId_idx" ON "SkinReview"("accountId");
