import { log, logError } from "@/lib/log";
import { recordAnnouncements } from "./announcement-store";
import { flushAnnouncements } from "./client";
import { botConfig } from "./config";
import { purgeExpired } from "./guild-store";
import { purgeStaleCards } from "@/lib/discord-profile/store";
import { dropOrphanLinkedRoles } from "@/lib/linked-roles/store";

/**
 * Runs at startup and every six hours (news depends on the date too). Never throws: a busy database costs a log
 * line and a retry.
 */

const EVERY_MS = 6 * 3600_000;
/** The bot may start after the site. */
const RETRY_FLUSH_MS = 60_000;
/** The next round is six hours away. */
export const RETRY_MS = 60_000;
export const RETRIES = 5;

async function chores(retries = RETRIES): Promise<void> {
  const config = botConfig();
  if (!config) return;
  try {
    const created = await recordAnnouncements();
    if (created > 0) {
      await log("info", "discord bot: new announcements", { created });
      await flushAnnouncements(config).catch(() => {
        setTimeout(() => void flushAnnouncements(config).catch(() => null), RETRY_FLUSH_MS).unref();
      });
    }
    const purged = await purgeExpired();
    const cards = await purgeStaleCards();
    const linkedRoles = await dropOrphanLinkedRoles();
    if (purged.guilds || purged.logs || cards || linkedRoles) await log("info", "discord bot: retention", { ...purged, cards, linkedRoles });
  } catch (error) {
    // A new container is still warming up and the database can answer late: only the last try is an error.
    if (retries > 0) {
      await log("warning", "discord bot: chores postponed", { error: error instanceof Error ? error.message : String(error), retriesLeft: retries });
      setTimeout(() => void chores(retries - 1), RETRY_MS).unref();
    } else {
      await logError("discord bot: startup chores failed", error);
    }
  }
}

export function startBotChores(): void {
  if (!botConfig()) return;
  void chores();
  setInterval(() => void chores(), EVERY_MS).unref();
}
