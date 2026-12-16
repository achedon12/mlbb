"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import Link from "@/components/link";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { readDailyStats } from "@/lib/daily-game-storage";
import { DAILY_GAMES, GAME_KEY, type DailyGameId } from "@/lib/daily-games";
import { readStats as readDleStats } from "@/lib/mlbbdle-storage";
import { SYNCED_EVENT } from "@/lib/progress-signal";
import { currentStreak } from "@/lib/quiz";
import { readStats as readQuizStats } from "@/lib/quiz-storage";
import { cn } from "@/lib/utils";

/**
 * After a daily game, the next one still to play today, in the order of
 * `ORDER`, and the longest running streak of the daily games. Read from what
 * the games already keep in the browser: nothing new is stored. Before
 * mounting it renders nothing.
 *
 * A tap is filed as "Next game" in the "Return" category, named after the
 * game it opens.
 */

type Game = "mlbbdle" | "quiz" | DailyGameId;

/** The two long-standing games first, then the newer ones. */
const ORDER: Game[] = ["mlbbdle", "quiz", ...DAILY_GAMES];
/** `nav.<key>` of each game's name. */
const KEY: Record<Game, string> = { mlbbdle: "mlbbdle", quiz: "quiz", ...GAME_KEY };

interface Today {
  played: Set<Game>;
  /** MLBBdle modes solved today, out of two. */
  dle: number;
  streak: number;
}

function readToday(day: string): Today {
  const quiz = readQuizStats();
  const dle = [readDleStats("classic"), readDleStats("skill")];
  const others = DAILY_GAMES.map((id) => [id, readDailyStats(id)] as const);
  const solved = dle.filter((s) => s.dernier === day).length;
  const played = new Set<Game>(others.filter(([, s]) => s.dernier === day).map(([id]) => id));
  if (quiz.dernier === day) played.add("quiz");
  if (solved === 2) played.add("mlbbdle");
  return {
    played,
    dle: solved,
    streak: Math.max(...[quiz, ...dle, ...others.map(([, s]) => s)].map((s) => currentStreak(s, day))),
  };
}

export function DailyNext({ from, day, className }: { from: Game; day: string; className?: string }) {
  const t = useT();
  const [today, setToday] = useState<Today | null>(null);

  useEffect(() => {
    const update = () => setToday(readToday(day));
    const first = setTimeout(update, 0);
    // Signed in, the account may bring a game played on another device.
    window.addEventListener(SYNCED_EVENT, update);
    return () => {
      clearTimeout(first);
      window.removeEventListener(SYNCED_EVENT, update);
    };
  }, [day]);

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
  const streak = today.streak >= 2 ? t("dailyNext.streak", { n: today.streak }) : null;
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
    </section>
  );
}
