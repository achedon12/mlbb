"use client";

import { useEffect, useState } from "react";
import { nextResetDaily, SERVER_TIMEZONE } from "@/lib/server-time";

/**
 * The page is prerendered: until the first tick, same-width dashes hold the
 * digits so nothing shifts. Labels come from the server so the home catalogue
 * stays out of the browser.
 */
export function ServerTimeChip({
  locale,
  timeLabel,
  resetLabel,
}: {
  locale: string;
  timeLabel: string;
  resetLabel: string;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  let time = "--:--";
  let wait = "-- h --";
  if (now !== null) {
    time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: SERVER_TIMEZONE }).format(now);
    const minutes = Math.max(0, Math.ceil((nextResetDaily(now) - now) / 60_000));
    const unit = (value: number, u: "hour" | "minute") =>
      new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "narrow" }).format(value);
    wait = `${unit(Math.floor(minutes / 60), "hour")} ${unit(minutes % 60, "minute")}`;
  }

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span>{timeLabel}</span>
      <span className="font-heading text-base font-bold text-chalk-100 transition-colors group-hover:text-gold-300">{time}</span>
      <span>
        {resetLabel} {wait}
      </span>
    </span>
  );
}
