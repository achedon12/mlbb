"use client";

import { useSyncExternalStore } from "react";
import { LOCALE_INTL, type Locale } from "@/i18n/config";

/**
 * Match times in the visitor's own time zone. The server does not know it:
 * it writes the UTC time (labelled UTC), and the browser rewrites it once
 * the page is hydrated — the same snapshot trick as the server clock.
 */

const subscribeToNothing = () => () => {};
const readTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || null;

function useTimezone(): string | null {
  return useSyncExternalStore(subscribeToNothing, readTimezone, () => null);
}

export function formatMatchTime(locale: Locale, iso: string, timeZone: string, withWeekday = false): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (iso.length === 10) {
    return new Intl.DateTimeFormat(LOCALE_INTL[locale], { day: "numeric", month: "short", timeZone: "UTC" }).format(d);
  }
  return new Intl.DateTimeFormat(LOCALE_INTL[locale], {
    ...(withWeekday ? { weekday: "short" } : {}),
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  }).format(d);
}

/** "17 Dec, 07:10 GMT+1": a match's start, local once hydrated, UTC before. */
export function MatchTime({ iso, locale, weekday = false, className }: { iso: string; locale: Locale; weekday?: boolean; className?: string }) {
  const timezone = useTimezone();
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {formatMatchTime(locale, iso, timezone ?? "UTC", weekday)}
    </time>
  );
}

// ─────────────────────────────────────────────────────────────
// Countdown to the next match
// ─────────────────────────────────────────────────────────────

let minute = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function tick() {
  minute = Math.floor(Date.now() / 60_000);
  listeners.forEach((l) => l());
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
}

function subscribeToMinutes(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) tick();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearTimeout(timer);
  };
}

const readMinute = () => minute || (minute = Math.floor(Date.now() / 60_000));

/** "2 d 4 h", "3 h 12 min", "8 min": the two largest units. */
export function durationText(locale: Locale, ms: number): string {
  const total = Math.max(1, Math.round(ms / 60_000));
  const days = Math.floor(total / 1440);
  const hours = Math.floor((total % 1440) / 60);
  const minutes = total % 60;
  const unit = (n: number, u: "day" | "hour" | "minute") =>
    new Intl.NumberFormat(LOCALE_INTL[locale], { style: "unit", unit: u, unitDisplay: "narrow" }).format(n);
  if (days > 0) return [unit(days, "day"), hours ? unit(hours, "hour") : null].filter(Boolean).join(" ");
  if (hours > 0) return [unit(hours, "hour"), minutes ? unit(minutes, "minute") : null].filter(Boolean).join(" ");
  return unit(minutes, "minute");
}

/**
 * Time left before a match: "in 3 h 12 min", then "started" once the hour
 * has passed (the result comes with the next sync). Nothing on the server:
 * the time left depends on when the page is read.
 */
export function Countdown({ iso, locale, labels }: { iso: string; locale: Locale; labels: { in: string; started: string } }) {
  const now = useSyncExternalStore(subscribeToMinutes, readMinute, () => null);
  if (now === null) return null;
  const left = new Date(iso).getTime() - now * 60_000;
  return <span>{left > 0 ? labels.in.replace("{time}", durationText(locale, left)) : labels.started}</span>;
}
