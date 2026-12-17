import type { Locale } from "@/i18n/config";
import { cardLabels, renderCard } from "./card";
import type { StoredCard } from "./store";

/** The key holds everything the picture depends on. Drawing costs CPU: two at a time, too slow ones given up. */

export const CARD_TTL_MS = 10 * 60_000;
/** 300 to 500 kB each: about 20 MB. */
const MAX_CARDS = 40;
const MAX_PARALLEL = 2;
const RENDER_TIMEOUT_MS = 20_000;

const drawn = new Map<string, { until: number; png: Promise<Buffer> }>();

let running = 0;
const waiting: (() => void)[] = [];

async function inTurn<T>(task: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await task();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("card drawing timed out")), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

export const cardKey = (card: Pick<StoredCard, "discordKey" | "snapshotAt" | "showId">, locale: Locale) =>
  `${card.discordKey}:${card.snapshotAt.getTime()}:${card.showId ? 1 : 0}:${locale}`;

export function cardPng(card: StoredCard, locale: Locale, now = Date.now()): Promise<Buffer> {
  const key = cardKey(card, locale);
  const known = drawn.get(key);
  if (known && known.until > now) return known.png;

  const snapshot = card.snapshot;
  if (!snapshot) return Promise.reject(new Error("no readable snapshot"));
  const png = inTurn(() => withTimeout(renderCard(snapshot, cardLabels(locale), { showId: card.showId, updatedAt: card.snapshotAt }), RENDER_TIMEOUT_MS));
  drawn.delete(key);
  drawn.set(key, { until: now + CARD_TTL_MS, png });
  png.catch(() => {
    if (drawn.get(key)?.png === png) drawn.delete(key);
  });
  for (const [k, v] of drawn) {
    if (drawn.size <= MAX_CARDS && v.until > now) break;
    drawn.delete(k);
  }
  return png;
}

export function forgetCard(discordKey: string): void {
  for (const key of drawn.keys()) if (key.startsWith(`${discordKey}:`)) drawn.delete(key);
}
