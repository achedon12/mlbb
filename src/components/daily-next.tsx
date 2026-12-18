"use client";

import { Flame } from "lucide-react";
import { SummaryShare, useDailyDay } from "@/components/daily-summary";
import Link from "@/components/link";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { DAILY_NAV_KEY as KEY, DAILY_ORDER as ORDER, type DailyGame as Game } from "@/lib/member-day";
import { cn } from "@/lib/utils";

/**
 * The next daily game still to play, the daily streak and today's summary, read from browser storage. Renders
 * nothing before mounting.
 */

export function DailyNext({ from, day, className }: { from: Game; day: string; className?: string }) {
  const t = useT();
  const today = useDailyDay(day);

  if (!today) return null;

  // From the game just played onwards, so five games chain instead of always pointing at the first.
  const at = ORDER.indexOf(from);
  const next = [...ORDER.slice(at + 1), ...ORDER.slice(0, at)].find((g) => !today.played.has(g)) ?? null;
  const name = next ? t(`nav.${KEY[next]}.label`) : "";
  const headline = next
    ? next === "mlbbdle" && today.dle === 1
      ? t("dailyNext.mlbbdleOne")
      : t("dailyNext.game", { game: name })
    : today.played.size === ORDER.length
      ? t("dailyNext.allDone")
      : null;
  const streak = today.streak >= 2 ? t("dailyNext.streak", { n: today.streak }) : today.streak === 1 ? t("dailyNext.streak1") : null;
  if (!headline && !streak) return null;

  return (
    <section
      aria-label={t("dailyNext.label")}
      className={cn(
        "bevel-sm flex flex-wrap items-center gap-x-4 gap-y-3 border border-night-700/70 bg-night-950/40 px-3 py-3 sm:px-4",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {headline && <p className="font-semibold text-chalk-100">{headline}</p>}
        {streak && (
          <p className={cn("inline-flex items-center gap-1.5 text-sm text-chalk-300", headline && "mt-0.5")}>
            <Flame size={14} aria-hidden className="shrink-0 text-gold-400" />
            {streak}
          </p>
        )}
      </div>
      {next && (
        <Link
          href={`/${next}`}
          onClick={() => trackEvent("Return", "Next game", next, today.streak)}
          className="bevel-sm inline-flex min-h-11 items-center justify-center bg-gold-500 px-4 py-2 text-sm font-semibold text-night-950 transition-colors hover:bg-gold-400"
        >
          {t("dailyNext.play")}
          <span className="sr-only"> : {name}</span> →
        </Link>
      )}
      {today.played.size > 0 && <SummaryShare state={today} day={day} className="basis-full" />}
    </section>
  );
}
