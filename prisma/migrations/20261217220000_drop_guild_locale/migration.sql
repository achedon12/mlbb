-- The bot speaks English only: a server no longer has a bot language.
-- AlterTable
ALTER TABLE "Guild" DROP COLUMN "locale";
