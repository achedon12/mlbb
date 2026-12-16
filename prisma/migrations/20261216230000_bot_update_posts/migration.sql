-- "What's new in the bot" posts: on by default, in the server's default channel.
ALTER TABLE "GuildSettings" ADD COLUMN     "botUpdatesChannelId" VARCHAR(20),
ADD COLUMN     "botUpdatesOff" BOOLEAN NOT NULL DEFAULT false;
