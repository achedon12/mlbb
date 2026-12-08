"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import Link from "@/components/link";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { readStats as readDleStats } from "@/lib/mlbbdle-storage";
import { SYNCED_EVENT } from "@/lib/progress-signal";
import { currentStreak } from "@/lib/quiz";
import { readStats as readQuizStats } from "@/lib/quiz-storage";
import { cn } from "@/lib/utils";

/**
 * After a daily game, the other one: the quiz once MLBBdle is solved, MLBBdle
 * once the quiz is finished, when it is still to play today, and the longest
 * running streak of the daily games. Read from what both games already keep
 * in the browser: nothing new is stored. Before mounting it renders nothing.
 *
 * A tap is filed as "Next game" in the "Return" category, named after the
 * game it opens.
 */

type Game = "mlbbdle" | "quiz";

interface Today {
  quiz: boolean;
  /** MLBBdle modes solved today, out of two. */
  dle: number;
  streak: number;
}

function readToday(day: string): Today {
  const quiz = readQuizStats();
  const dle = [readDleStats("classic"), readDleStats("skill")];
  return {
    quiz: quiz.dernier === day,
    dle: dle.filter((s) => s.dernier === day).length,
    streak: Math.max(currentStreak(quiz, day), ...dle.map((s) => currentStreak(s, day))),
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

  const next: Game | null = from === "mlbbdle" ? (today.quiz ? null : "quiz") : today.dle < 2 ? "mlbbdle" : null;
  const allDone = today.quiz && today.dle === 2;
  const headline = next === "quiz"
    ? t("dailyNext.quiz")
    : next === "mlbbdle"
      ? t(today.dle === 1 ? "dailyNext.mlbbdleOne" : "dailyNext.mlbbdle")
      : allDone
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
          {t(next === "quiz" ? "dailyNext.playQuiz" : "dailyNext.playMlbbdle")} →
        </Link>
      )}
    </section>
  );
}
