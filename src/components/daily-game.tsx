"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Share2 } from "lucide-react";
import { classesChip } from "@/components/chip";
import { DailyNext } from "@/components/daily-next";
import { DexNotice, Flash } from "@/components/dex-states";
import { GameSkeleton } from "@/components/game-skeleton";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import { trackEvent, trackShare } from "@/lib/analytics";
import { drawPractice, GAME_KEY, gameNumber, type DailyGameId } from "@/lib/daily-games";
import { loadDailyPuzzle, readDailyGame, readDailyStats, writeDailyGame, writeDailyStats } from "@/lib/daily-game-storage";
import { currentStreak, dayUtc, saveMatch, shiftDay, STATS_EMPTY, type StatsQuiz } from "@/lib/quiz";
import { site } from "@/lib/site";
import { recordSupportWin } from "@/lib/support-prompt";
import { cn } from "@/lib/utils";

/**
 * The frame of the newer daily games: the day's puzzle, the memory of the
 * game in progress, the stats, and the result panel (share text, streak,
 * countdown, next game). Each game brings its board and its rules.
 *
 * Matomo, category "Daily game": "Game start" on the first move, "Game end"
 * with the score, "Practice end"; all named after the game.
 */
export const primaryButton =
  "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 bg-gold-500 px-4 py-2 font-semibold text-night-950 transition-colors hover:bg-gold-400 disabled:cursor-not-allowed disabled:bg-night-700 disabled:text-chalk-500";
export const secondaryButton =
  "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border border-night-600 px-4 py-2 text-sm text-chalk-300 transition-colors hover:border-gold-500 hover:text-gold-400";

export interface DailyGame<P, S> {
  id: DailyGameId;
  day: string;
  /** Number of the practice puzzle, null for the day's. */
  practice: number | null;
  puzzle: P;
  state: S;
  done: boolean;
  /** The game ended during this visit, not on an earlier one. */
  justFinished: boolean;
  stats: StatsQuiz;
  /** Keeps a move. */
  play: (state: S) => void;
  /** Keeps the last move and records the day, with its score. */
  finish: (state: S, score: number) => void;
  /** The new day once midnight has passed; in practice, another puzzle. */
  next: () => void;
}

/** The two modes; practice is only mounted when first opened, then keeps its game. */
export function DailyGameFrame<P, S>({
  id,
  initial,
  children,
}: {
  id: DailyGameId;
  /** State of a game not started: a constant of the module. */
  initial: S;
  children: (game: DailyGame<P, S>) => ReactNode;
}) {
  const t = useT();
  const [practice, setPractice] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <div>
      <div role="group" aria-label={t("pages.dailyGame.mode")} className="mb-6 flex flex-wrap gap-2">
        {[false, true].map((p) => (
          <button
            key={String(p)}
            type="button"
            aria-pressed={practice === p}
            onClick={() => {
              setPractice(p);
              if (p) setOpened(true);
            }}
            className={cn(classesChip(practice === p), "min-h-11")}
          >
            {t(p ? "pages.dailyGame.practice" : "pages.dailyGame.daily")}
          </button>
        ))}
      </div>
      <div hidden={practice}>
        <Daily id={id} initial={initial}>
          {children}
        </Daily>
      </div>
      {opened && (
        <div hidden={!practice}>
          <Practice id={id} initial={initial}>
            {children}
          </Practice>
        </div>
      )}
    </div>
  );
}

type ModeProps<P, S> = { id: DailyGameId; initial: S; children: (game: DailyGame<P, S>) => ReactNode };

/** A puzzle by its key (day or practice number); reloadable after an error. */
function usePuzzle<P>(id: DailyGameId, key: string | null) {
  const [loaded, setLoaded] = useState<{ key: string; value: P | "error" } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!key) return;
    let active = true;
    loadDailyPuzzle<P>(id, key).then(
      (value) => active && setLoaded({ key, value }),
      () => active && setLoaded({ key, value: "error" }),
    );
    return () => {
      active = false;
    };
  }, [id, key, attempt]);
  const retry = () => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  };
  return { puzzle: loaded && loaded.key === key ? loaded.value : null, retry };
}

function Waiting({ error, retry }: { error: boolean; retry: () => void }) {
  const t = useT();
  if (!error) return <GameSkeleton label={t("pages.dailyGame.loading")} clues={1} className="min-h-[24rem]" />;
  return (
    <DexNotice role="alert" tone="error" title={t("dexStates.errorTitle")}>
      <p>{t("pages.dailyGame.loadError")}</p>
      <button type="button" onClick={retry} className={cn(secondaryButton, "mt-3")}>
        {t("pages.dailyGame.retry")}
      </button>
    </DexNotice>
  );
}

function Daily<P, S>({ id, initial, children }: ModeProps<P, S>) {
  const [day, setDay] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ state: S; done: boolean }>({ state: initial, done: false });
  const [stats, setStats] = useState<StatsQuiz>(STATS_EMPTY);
  const [justFinished, setJustFinished] = useState(false);
  const { puzzle, retry } = usePuzzle<P>(id, day);

  const open = useCallback(() => {
    const today = dayUtc(new Date());
    const kept = readDailyGame<S>(id, today);
    setDay(today);
    setSaved(kept ? { state: kept.state, done: kept.done } : { state: initial, done: false });
    setStats(readDailyStats(id));
    setJustFinished(false);
  }, [id, initial]);

  // Clock and storage are only known in the browser.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read after mounting
  useEffect(open, [open]);

  if (!day || !puzzle || puzzle === "error") return <Waiting error={puzzle === "error"} retry={retry} />;

  const keep = (state: S, done: boolean) => {
    if (!readDailyGame<S>(id, day)) trackEvent("Daily game", "Game start", id);
    setSaved({ state, done });
    writeDailyGame(id, { day, state, done });
  };

  return (
    <Fragment key={day}>
      {children({
        id,
        day,
        practice: null,
        puzzle,
        state: saved.state,
        done: saved.done,
        justFinished,
        stats,
        play: (state) => !saved.done && keep(state, false),
        finish: (state, score) => {
          if (saved.done) return;
          keep(state, true);
          setJustFinished(true);
          const next = saveMatch(readDailyStats(id), day, score);
          writeDailyStats(id, next);
          setStats(next);
          trackEvent("Daily game", "Game end", id, score);
          recordSupportWin();
        },
        next: open,
      })}
    </Fragment>
  );
}

/** Endless games from the practice pool; nothing is kept nor counted in the stats. */
function Practice<P, S>({ id, initial, children }: ModeProps<P, S>) {
  const [recent, setRecent] = useState<number[]>(() => [drawPractice([])]);
  const [saved, setSaved] = useState<{ state: S; done: boolean }>({ state: initial, done: false });
  const number = recent[0];
  const { puzzle, retry } = usePuzzle<P>(id, `practice-${number}`);

  if (!puzzle || puzzle === "error") return <Waiting error={puzzle === "error"} retry={retry} />;
  return (
    <Fragment key={number}>
      {children({
        id,
        day: "",
        practice: number,
        puzzle,
        state: saved.state,
        done: saved.done,
        justFinished: saved.done,
        stats: STATS_EMPTY,
        play: (state) => setSaved({ state, done: false }),
        finish: (state, score) => {
          setSaved({ state, done: true });
          trackEvent("Daily game", "Practice end", id, score);
        },
        next: () => {
          setSaved({ state: initial, done: false });
          setRecent([drawPractice(recent), ...recent].slice(0, 30));
        },
      })}
    </Fragment>
  );
}

/** "No. 12 · 28 December 2026", above the board. */
export function DailyGameLabel({ game }: { game: { day: string; practice: number | null } }) {
  const t = useT();
  const locale = useLocale();
  const { day, practice } = game;
  if (practice) return <p className="text-xs uppercase tracking-wide text-chalk-500">{t("pages.dailyGame.practiceNumber", { n: practice })}</p>;
  const date = new Intl.DateTimeFormat(LOCALE_INTL[locale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  return <p className="text-xs uppercase tracking-wide text-chalk-500">{t("pages.dailyGame.number", { n: gameNumber(day), date })}</p>;
}

/** The end of a game: the verdict, the answer (`children`), the share text, the stats, the next game. */
export function DailyGameResult<P, S>({
  game,
  won,
  title,
  shareTitle,
  rows,
  children,
}: {
  game: DailyGame<P, S>;
  won: boolean;
  title: string;
  /** First line of the shared text, after the game's name and number: "8/9". */
  shareTitle: string;
  /** Emoji rows, without spoilers. */
  rows: string[];
  children?: ReactNode;
}) {
  const t = useT();
  const locale = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<"copied" | "shared" | "error" | null>(null);
  const streak = currentStreak(game.stats, game.day);
  const name = t(`nav.${GAME_KEY[game.id]}.label`);
  const text = [
    `${name} #${gameNumber(game.day)} · ${shareTitle}${streak >= 2 ? ` 🔥${streak}` : ""}`,
    ...rows,
    `${site.url}/${locale}/${game.id}`,
  ].join("\n");

  // Announced at once by a screen reader when the game ends, not when a finished day is reopened.
  const fresh = game.justFinished;
  useEffect(() => {
    if (fresh) heading.current?.focus();
  }, [fresh]);

  async function share() {
    if (window.matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        setStatus("shared");
        trackShare(name, "native");
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      trackShare(name, "clipboard");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="win-panel relative mt-6 p-4 sm:p-6">
      <div aria-hidden className="game-stage absolute inset-0 shadow-[inset_0_3px_0_var(--color-gold-400)]" />
      <div className="relative">
        <h3
          ref={heading}
          tabIndex={-1}
          className={cn("display-caps text-[2.2rem] outline-none sm:text-[3rem]", won ? "win-punch text-gold-400" : "text-chalk-100")}
        >
          {title}
        </h3>
        {children && <div className="mt-4">{children}</div>}
        {/* Right under the result: on a phone, below the sharing and the figures it went unseen. */}
        {!game.practice && <DailyNext from={game.id} day={game.day} className="mt-5" />}
        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
          {rows.length > 0 && (
            <pre aria-hidden className="font-sans text-xl leading-snug tracking-wider">
              {rows.join("\n")}
            </pre>
          )}
          {game.practice ? (
            <button type="button" onClick={game.next} className={primaryButton}>
              {t("pages.dailyGame.another")}
            </button>
          ) : (
          <div className="flex-1 space-y-3">
            <button type="button" onClick={share} className={cn(primaryButton, "w-full sm:w-auto")}>
              <Share2 size={16} aria-hidden />
              {t("pages.dailyGame.share")}
            </button>
            <p aria-live="polite" className="min-h-5 text-sm">
              {status && <Flash tone={status === "error" ? "error" : "ok"}>{t(`pages.dailyGame.${status}`)}</Flash>}
            </p>
            <Countdown day={game.day} onNewDay={game.next} />
          </div>
          )}
        </div>
        {!game.practice && (
          <>
        <dl className="mt-6 grid grid-cols-3 gap-2">
          {(
            [
              ["played", game.stats.joues],
              ["streak", streak],
              ["best", game.stats.meilleure],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="bevel-sm border border-night-700/70 bg-night-950/40 p-3 text-center">
              <dt className="text-[0.7rem] uppercase tracking-wide text-chalk-500">{t(`pages.dailyGame.stats.${key}`)}</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums text-chalk-100">{value}</dd>
            </div>
          ))}
        </dl>
          </>
        )}
      </div>
    </section>
  );
}

/** Countdown to midnight UTC; once past, the new puzzle starts with one click. */
function Countdown({ day, onNewDay }: { day: string; onNewDay: () => void }) {
  const t = useT();
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const end = Date.parse(`${shiftDay(day, 1)}T00:00:00Z`);
    const update = () => setRemaining(end - Date.now());
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [day]);
  if (remaining === null) return null;
  if (remaining <= 0)
    return (
      <button type="button" onClick={onNewDay} className={secondaryButton}>
        {t("pages.dailyGame.newPuzzle")}
      </button>
    );
  const s = Math.floor(remaining / 1000);
  const time = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  // The text changes every second: kept out of any announced region.
  return (
    <p className="text-sm text-chalk-400">
      {t("pages.dailyGame.next")} <span className="font-semibold tabular-nums text-chalk-100">{time}</span>
    </p>
  );
}
