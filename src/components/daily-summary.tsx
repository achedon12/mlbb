"use client";

import { useEffect, useState } from "react";
import { Check, Flame, Share2 } from "lucide-react";
import { Flash } from "@/components/dex-states";
import Link from "@/components/link";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { DAILY_NAV_KEY, DAILY_ORDER, readDay, summaryText, type DailyGame, type DayState } from "@/lib/member-day";
import { PROGRESS_EVENT, SYNCED_EVENT } from "@/lib/progress-signal";
import { dayUtc } from "@/lib/quiz";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The daily streak (any game finished counts the day) and today's summary to share. Read from browser storage:
 * nothing before mounting.
 */

/** `day`: the puzzle's day; today (UTC) when left out. */
export function useDailyDay(day?: string): DayState | null {
  const [state, setState] = useState<DayState | null>(null);
  useEffect(() => {
    const update = () => setState(readDay(day ?? dayUtc(new Date())));
    const first = setTimeout(update, 0);
    // Signed in, the account may bring a game played on another device.
    window.addEventListener(SYNCED_EVENT, update);
    window.addEventListener(PROGRESS_EVENT, update);
    return () => {
      clearTimeout(first);
      window.removeEventListener(SYNCED_EVENT, update);
      window.removeEventListener(PROGRESS_EVENT, update);
    };
  }, [day]);
  return state;
}

/**
 * Matomo "Daily game" / "Summary share", not trackShare: category "Share" is a goal counting each game's own
 * result, which this would count twice.
 */
export function SummaryShare({ state, day, className }: { state: DayState; day: string; className?: string }) {
  const t = useT();
  const locale = useLocale();
  const [status, setStatus] = useState<"copied" | "shared" | "error" | null>(null);

  async function share() {
    const names = Object.fromEntries(DAILY_ORDER.map((g) => [g, t(`nav.${DAILY_NAV_KEY[g]}.label`)])) as Record<DailyGame, string>;
    const date = new Intl.DateTimeFormat(LOCALE_INTL[locale], { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
    const text = summaryText({ date, state, names, url: `${site.url}/${locale}/games` });
    if (window.matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        setStatus("shared");
        trackEvent("Daily game", "Summary share", "native", state.played.size);
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      trackEvent("Daily game", "Summary share", "clipboard", state.played.size);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <button
        type="button"
        onClick={share}
        className="bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border border-night-600 px-4 py-2 text-sm text-chalk-300 transition-colors hover:border-gold-500 hover:text-gold-400"
      >
        <Share2 size={16} aria-hidden />
        {t("dailySummary.share")}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm">
        {status && <Flash tone={status === "error" ? "error" : "ok"}>{t(`dailySummary.${status}`)}</Flash>}
      </p>
    </div>
  );
}

/** The games hub's block: the streak, which games are done today, the summary. */
export function DailySummary() {
  const t = useT();
  const state = useDailyDay();
  if (!state) return null;
  const day = dayUtc(new Date());

  return (
    <section aria-labelledby="daily-summary" className="bevel-lg border border-night-700/70 bg-night-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="daily-summary" className="font-heading text-2xl font-bold text-chalk-100">
            {t("dailySummary.title")}
          </h2>
          <p className="mt-1 text-sm text-chalk-400">{t("dailySummary.count", { n: state.played.size, max: DAILY_ORDER.length })}</p>
        </div>
        <p className="flex items-center gap-2">
          <Flame size={28} aria-hidden className={state.streak > 0 ? "text-gold-400" : "text-chalk-500"} />
          <span>
            <span className="block font-heading text-2xl font-bold tabular-nums text-chalk-100">
              {state.streak > 0 ? t("dailySummary.streak", { n: state.streak }) : t("dailySummary.noStreak")}
            </span>
            {state.best > state.streak && <span className="block text-xs text-chalk-500">{t("dailySummary.best", { n: state.best })}</span>}
          </span>
        </p>
      </div>
      <p className="mt-2 text-sm text-chalk-400">{t("dailySummary.hint")}</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {DAILY_ORDER.map((game) => {
          const done = state.played.has(game);
          return (
            <li key={game}>
              <Link
                href={`/${game}`}
                className={cn(
                  "bevel-sm inline-flex min-h-10 items-center gap-1.5 border px-3 py-1.5 text-sm font-semibold transition-colors",
                  done ? "border-emerald-600/70 bg-emerald-900/30 text-chalk-100" : "border-night-600 text-chalk-300 hover:border-gold-500 hover:text-gold-400",
                )}
              >
                {done && <Check size={14} aria-hidden className="text-emerald-400" />}
                {t(`nav.${DAILY_NAV_KEY[game]}.label`)}
                {game === "mlbbdle" && !done && state.dle === 1 && <span className="tabular-nums">1/2</span>}
                <span className="sr-only"> : {t(done ? "dailySummary.done" : "dailySummary.todo")}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {state.played.size > 0 && <SummaryShare state={state} day={day} className="mt-4" />}
    </section>
  );
}
