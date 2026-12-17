-- The weekly recap's channel, per server (null: off).
ALTER TABLE "GuildSettings" ADD COLUMN "weeklyRecapChannelId" VARCHAR(20);
