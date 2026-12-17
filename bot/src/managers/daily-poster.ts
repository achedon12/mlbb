import { makeView } from "../embeds/common.js";
import { dailyPost, siteGamePost } from "../embeds/daily.js";
import { dayUtc } from "../games/state.js";
import { isLocale } from "../i18n/index.js";
import { log } from "../log.js";
import type { SiteClient } from "../site/internal-api.js";
import { SITE_GAMES, type Daily, type SiteGame } from "../site/schemas.js";
import { runLimited } from "./delivery.js";
import { classifyError, type Poster } from "./poster.js";

/**
 * The daily posts (MLBBdle, quiz, and the games played on the site), at each server's chosen UTC hour.
 *
 * Checked every minute; the work runs once per hour, on the servers the
 * site lists for that hour (`GET /api/bot/daily/guilds?hour=`), not on
 * every server's settings. Before posting, the bot looks at its own recent
 * messages in the channel for today's Play button: a restart in the middle
 * of the hour never posts twice.
 */

const CHECK_INTERVAL_MS = 60 * 1000;
/** A failed round (the site restarting during a deploy, Discord down) is tried again this often, within its hour. */
export const RETRY_INTERVAL_MS = 5 * 60 * 1000;
const POST_CONCURRENCY = 4;

type DailyGame = "mlbbdle" | "quiz" | SiteGame;
const isSiteGame = (game: DailyGame): game is SiteGame => (SITE_GAMES as readonly string[]).includes(game);

/** Null when the site has nothing for this game that day. */
function postOf(view: ReturnType<typeof makeView>, game: DailyGame, day: string, d: Daily) {
  if (isSiteGame(game)) return d.games ? siteGamePost(view, game, day, d.games.number, d.games[game]) : null;
  return dailyPost(view, game, day, game === "quiz" ? (d.quiz?.numero ?? d.number) : d.number);
}

export interface DailyPosterDeps {
  site: Pick<SiteClient, "dailyGuilds" | "daily">;
  poster: Poster;
  siteUrl: string;
  botId: string;
  /** See `DeliveryDeps.ownsChannel`. */
  ownsChannel?: (guildId: string, channelId: string) => Promise<boolean>;
  now?: () => number;
}

export class DailyPoster {
  private lastHour: string | null = null;
  private retryAt = 0;
  /** A round can outlast the one-minute check: the next tick waits for it instead of posting alongside. */
  private running = false;
  private timer: NodeJS.Timeout | null = null;
  private readonly posted = new Set<string>();
  private readonly now: () => number;

  constructor(private readonly deps: DailyPosterDeps) {
    this.now = deps.now ?? Date.now;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(), CHECK_INTERVAL_MS);
    this.timer.unref();
    void this.tick();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /**
   * Runs the hour's posts once per UTC hour. A round that failed, entirely or
   * for one channel, is run again every few minutes until the hour ends:
   * posting is idempotent (each message carries its day's marker), so the
   * channels already served are skipped.
   */
  async tick(): Promise<void> {
    const now = new Date(this.now());
    const hourKey = now.toISOString().slice(0, 13);
    if (hourKey === this.lastHour) return;
    if (now.getTime() < this.retryAt || this.running) return;
    this.running = true;
    let failed = true;
    try {
      failed = (await this.round(now.getUTCHours(), dayUtc(now.getTime()))).failed > 0;
    } catch (error) {
      log.warn("daily posts failed", { error });
    } finally {
      this.running = false;
    }
    if (failed) this.retryAt = now.getTime() + RETRY_INTERVAL_MS;
    else {
      this.lastHour = hourKey;
      this.retryAt = 0;
    }
  }

  async run(hour: number, day: string): Promise<number> {
    return (await this.round(hour, day)).sent;
  }

  private async round(hour: number, day: string): Promise<{ sent: number; failed: number }> {
    for (const key of this.posted) if (!key.startsWith(day)) this.posted.delete(key);
    const guilds = await this.deps.site.dailyGuilds(hour);
    let count = 0;
    let failed = 0;
    await runLimited(
      guilds.map(({ guildId, ...settings }) => async () => {
        const locale = isLocale(settings.locale) ? settings.locale : "en";
        for (const [game, channelId] of [
          ["mlbbdle", settings.dailyMlbbdleChannelId],
          ["quiz", settings.dailyQuizChannelId],
          ["pick-ban", settings.dailyPickBanChannelId],
          ["draft-spy", settings.dailyDraftSpyChannelId],
          ["exact-gold", settings.dailyExactGoldChannelId],
        ] as const) {
          if (!channelId) continue;
          if (this.deps.ownsChannel && !(await this.deps.ownsChannel(guildId, channelId).catch(() => false))) continue;
          const result = await this.postOnce(game, day, channelId, locale);
          if (result === "sent") count++;
          if (result === "failed") failed++;
        }
      }),
      POST_CONCURRENCY,
    );
    if (count) log.info("daily posts sent", { count, hour });
    return { sent: count, failed };
  }

  private async postOnce(
    game: DailyGame,
    day: string,
    channelId: string,
    locale: Parameters<typeof makeView>[0],
  ): Promise<"sent" | "skipped" | "failed"> {
    const key = `${day}:${game}:${channelId}`;
    if (this.posted.has(key)) return "skipped";
    const marker = `daily:${game}:${day}`;
    try {
      const recent = await this.deps.poster.recentCustomIds(channelId, this.deps.botId);
      if (recent.includes(marker)) {
        this.posted.add(key);
        return "skipped";
      }
      // Cached by the site client: one request per language and day.
      const post = postOf(makeView(locale, this.deps.siteUrl, `daily-${game}`), game, day, await this.deps.site.daily(day, locale));
      if (!post) return "skipped";
      await this.deps.poster.post(channelId, post);
      this.posted.add(key);
      return "sent";
    } catch (error) {
      // A channel the bot can no longer use is skipped for the day rather than retried every hour.
      log.warn("daily post failed", { game, error });
      if (classifyError(error) === "forbidden") {
        this.posted.add(key);
        return "skipped";
      }
      return "failed";
    }
  }
}
