import { log, logError } from "@/lib/log";
import { recordAnnouncements } from "./announcement-store";
import { flushAnnouncements } from "./client";
import { botConfig } from "./config";
import { purgeExpired } from "./guild-store";
import { purgeStaleCards } from "@/lib/discord-profile/store";
import { dropOrphanLinkedRoles } from "@/lib/linked-roles/store";

/**
 * Bot chores of the site process: at startup (a data sync arrives through
 * a redeployment), then every six hours, since what counts as news also
 * depends on the date (a skin released today, a new calendar month).
 *
 * - record the announcements found in the data, and ask the bot to post the
 *   new ones right away (the bot also polls; a bot still starting just
 *   delivers them later);
 * - delete the servers gone for 30 days and the old command logs, and the
 *   /profile cards whose figures are older than 30 days, then the linked
 *   role grants left without a card (their values cleared on Discord).
 *
 * Never throws: a database that does not answer (a server busy swapping its
 * containers) costs a log line, and another try a minute later.
 */

const EVERY_MS = 6 * 3600_000;
/** The bot may start after the site: a first flush that fails is tried again once. */
const RETRY_FLUSH_MS = 60_000;
/** Failed chores are tried again after this, this many times: the next round is six hours away. */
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
    await logError("discord bot: startup chores failed", error);
    if (retries > 0) setTimeout(() => void chores(retries - 1), RETRY_MS).unref();
  }
}

export function startBotChores(): void {
  if (!botConfig()) return;
  void chores();
  setInterval(() => void chores(), EVERY_MS).unref();
}
