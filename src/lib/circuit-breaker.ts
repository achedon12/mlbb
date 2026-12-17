/**
 * Hammering a service that answers 429 or 5xx only lengthens the wait: pauses for `Retry-After`, else a doubling
 * minute.
 */
export interface Breaker {
  paused(now?: number): boolean;
  record(status: number, retryAfter: string | null, now?: number): void;
  reset(): void;
}

/** Overloaded or down, not a wrong request. */
export const isOutage = (status: number) => status === 429 || status >= 500;

/** A number of seconds or an HTTP date. */
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const value = header.trim();
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  const date = Date.parse(value);
  if (Number.isNaN(date)) return null;
  return Math.max(0, date - now);
}

export function createBreaker(baseMs = 60_000, maxMs = 10 * 60_000): Breaker {
  let pausedUntil = 0;
  let failures = 0;
  return {
    paused: (now = Date.now()) => now < pausedUntil,
    record(status, retryAfter, now = Date.now()) {
      if (!isOutage(status)) {
        failures = 0;
        pausedUntil = 0;
        return;
      }
      // Requests in flight when the pause started must not stretch it.
      if (now < pausedUntil) return;
      failures += 1;
      const base = retryAfterMs(retryAfter, now) ?? baseMs;
      const wait = Math.min(maxMs, Math.max(1000, base) * 2 ** (failures - 1));
      pausedUntil = now + wait;
    },
    reset() {
      failures = 0;
      pausedUntil = 0;
    },
  };
}
