import { log } from "../log.js";
import { errorLabel } from "./poster.js";

/**
 * One-shot work a shard does once it is ready (open /lfg posts and tickets
 * read back, temporary voice channels swept): it reads the site, and during
 * a deploy the site restarts at the same moment, so the first try often
 * meets a SiteUnavailableError. Tried again with backoff (5 s, 10 s, 20 s,
 * then every 30 s) until it works, for up to ten minutes. Never throws.
 */

export const RETRY_FIRST_DELAY_MS = 5_000;
export const RETRY_MAX_DELAY_MS = 30_000;
export const RETRY_GIVE_UP_MS = 10 * 60_000;

export interface RetryOptions {
  firstDelayMs?: number;
  maxDelayMs?: number;
  giveUpAfterMs?: number;
  /** Injected by the tests. */
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

const realSleep = (ms: number) =>
  new Promise<void>((resolve) => {
    // Unref'd: a pending retry never keeps a stopping process alive.
    setTimeout(resolve, ms).unref();
  });

/** The waits between tries: doubling from the first, capped. */
export function retryDelay(attempt: number, firstDelayMs = RETRY_FIRST_DELAY_MS, maxDelayMs = RETRY_MAX_DELAY_MS): number {
  return Math.min(maxDelayMs, firstDelayMs * 2 ** Math.max(0, attempt - 1));
}

/**
 * Runs `task` until it resolves, waiting more between failures, at most
 * `giveUpAfterMs` after the first try. True when it ended up done.
 */
export async function retryStartup(label: string, task: () => Promise<unknown>, options: RetryOptions = {}): Promise<boolean> {
  const { firstDelayMs = RETRY_FIRST_DELAY_MS, maxDelayMs = RETRY_MAX_DELAY_MS, giveUpAfterMs = RETRY_GIVE_UP_MS, sleep = realSleep, now = Date.now } =
    options;
  const started = now();
  for (let attempt = 1; ; attempt++) {
    try {
      await task();
      if (attempt > 1) log.info(`${label}: done after a retry`, { attempts: attempt });
      return true;
    } catch (error) {
      const delay = retryDelay(attempt, firstDelayMs, maxDelayMs);
      if (now() - started + delay > giveUpAfterMs) {
        log.warn(`${label}: given up`, { attempts: attempt, error: errorLabel(error) });
        return false;
      }
      // Said once, then quiet until it works or gives up: a deploy can take minutes.
      if (attempt === 1) log.warn(`${label}: failed, trying again`, { retryInMs: delay, error: errorLabel(error) });
      await sleep(delay);
    }
  }
}
