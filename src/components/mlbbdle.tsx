"use client";

import { DexNotice } from "@/components/dex-states";
import { GameSkeleton } from "@/components/game-skeleton";
import { Flash } from "@/components/dex-states";
import Image from "next/image";
import { useAccountPrompt } from "@/components/account-prompt";
import { useDiscordMoment } from "@/components/discord-moment";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Dices, Eye, Share2, SkipForward } from "lucide-react";
import Link from "@/components/link";
import { buildCatalog, ClassicGame, SkillGame, type MlbbdleCatalog } from "@/components/mlbbdle-games";
import { HeroPortrait } from "@/components/hero-portrait";
import { classesChip, FilterGroup } from "@/components/chip";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import {
  averageGuesses,
  classicGrid,
  drawRandom,
  LAST_BUCKET,
  recordWin,
  shareText,
  skillGrid,
  type MlbbdleHero,
  type MlbbdlePuzzle,
  type SkillPuzzle,
} from "@/lib/mlbbdle";
import {
  loadPuzzle,
  readGame,
  readPractice,
  readStats,
  writeGame,
  writePractice,
  writeStats,
  type DailyGuesses,
  type DailyMode,
  type PracticeRecord,
} from "@/lib/mlbbdle-storage";
import { shiftDay, dayUtc, currentStreak, STATS_EMPTY, type StatsQuiz } from "@/lib/quiz";
import { loadPool } from "@/lib/quiz-storage";
import { trackEvent, trackShare } from "@/lib/analytics";
import { SYNCED_EVENT } from "@/lib/progress-signal";
import { cellsFromEmoji } from "@/lib/share-card";
import { ShareImageButton } from "@/components/share-image-button";
import { SupportCard } from "@/components/support-links";
import { DailyNext } from "@/components/daily-next";
import { recordSupportWin } from "@/lib/support-prompt";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * MLBBdle: two puzzles a day (classic, skill), the same for everyone, and
 * endless practice.
 *
 * The page is static: it only brings the compared roster. The daily puzzle
 * arrives after mounting, for the visitor's UTC date
 * (`/mlbbdle/day/<language>-<date>.json`); skill-mode practice reuses the
 * quiz pool, fetched only when first opened.
 */

type Mode = DailyMode | "practice";
const DAILY_MODES: DailyMode[] = ["classic", "skill"];

const primaryButton =
  "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 bg-gold-500 px-4 py-2 font-semibold text-night-950 transition-colors hover:bg-gold-400";
const secondaryButton =
  "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border border-night-600 px-4 py-2 text-sm text-chalk-300 transition-colors hover:border-gold-500 hover:text-gold-400";

export function Mlbbdle({ heroes, labels }: { heroes: MlbbdleHero[]; labels: Record<string, string> }) {
  const discord = useDiscordMoment();
  const prompt = useAccountPrompt();
  const t = useT();
  const language = useLocale();
  const catalog = useMemo(() => buildCatalog(heroes, labels), [heroes, labels]);
  const [mode, setMode] = useState<Mode>("classic");
  // Practice is only mounted when first opened, then stays mounted.
  const [practiceOpened, setPracticeOpened] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState<MlbbdlePuzzle | "error" | null>(null);
  const [guesses, setGuesses] = useState<DailyGuesses>({ classic: [], skill: [] });
  const [stats, setStats] = useState<Record<DailyMode, StatsQuiz>>({ classic: STATS_EMPTY, skill: STATS_EMPTY });
  const [attempt, setAttempt] = useState(0);
  const winTitle = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);

  // The day and the memory are read after mounting: the static page knows
  // neither the visitor's clock nor their browser.
  useEffect(() => {
    const today = dayUtc(new Date());
    /* eslint-disable react-hooks/set-state-in-effect -- clock and storage read after mounting */
    setDay(today);
    setGuesses(readGame(today));
    setStats({ classic: readStats("classic"), skill: readStats("skill") });
    /* eslint-enable react-hooks/set-state-in-effect */
    // Signed in, the account may bring days played on another device.
    const reread = () => setStats({ classic: readStats("classic"), skill: readStats("skill") });
    window.addEventListener(SYNCED_EVENT, reread);
    return () => window.removeEventListener(SYNCED_EVENT, reread);
  }, []);

  useEffect(() => {
    if (!day) return;
    let active = true;
    loadPuzzle(language, day).then(
      (p) => active && setPuzzle(p),
      () => active && setPuzzle("error"),
    );
    return () => {
      active = false;
    };
  }, [day, language, attempt]);

  // Focus moves to the win panel once the hero is found: a screen reader announces it at once.
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    winTitle.current?.focus();
  }, [guesses]);

  function chooseMode(m: Mode) {
    setMode(m);
    if (m === "practice") setPracticeOpened(true);
  }

  const answerOf = (p: MlbbdlePuzzle, m: DailyMode) => (m === "classic" ? p.classic : p.skill?.answer);
  const isSolved = (m: DailyMode) => {
    const answer = puzzle && puzzle !== "error" ? answerOf(puzzle, m) : undefined;
    return Boolean(answer && guesses[m].includes(answer));
  };

  function play(m: DailyMode, slug: string) {
    if (!day || !puzzle || puzzle === "error") return;
    const answer = answerOf(puzzle, m);
    const current = guesses[m];
    if (!answer || current.includes(answer) || current.includes(slug)) return;
    const next = { ...guesses, [m]: [...current, slug] };
    setGuesses(next);
    writeGame(day, next);
    if (slug === answer) {
      const updated = recordWin(readStats(m), day, next[m].length);
      writeStats(m, updated);
      setStats((s) => ({ ...s, [m]: updated }));
      trackEvent("MLBBdle", "Solve", m, next[m].length);
      recordSupportWin();
      // After the win banner had its moment; one card at a time.
      if (!discord.offer("mlbbdle", 2500)) {
        const other = readStats(m === "classic" ? "skill" : "classic");
        prompt.offer("mlbbdle", { solves: updated.joues + other.joues }, 2500);
      }
      shouldFocus.current = true;
    }
  }

  function newDay() {
    const today = dayUtc(new Date());
    setPuzzle(null);
    setGuesses(readGame(today));
    setDay(today);
  }

  return (
    <div>
      {discord.card}
      {prompt.card}
      <FilterGroup legend={t("pages.mlbbdleUI.mode")} widthLegend="" className="mb-6">
        {/* The site's chips are 32 px tall: same look here, but finger-sized. */}
        {(["classic", "skill", "practice"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => chooseMode(m)}
            className={cn(classesChip(mode === m), "inline-flex min-h-11 items-center gap-1.5")}
          >
            {t(`pages.mlbbdleUI.modes.${m}`)}
            {m !== "practice" && isSolved(m) && (
              <>
                <Check size={14} aria-hidden />
                <span className="sr-only"> ({t("pages.mlbbdleUI.solved")})</span>
              </>
            )}
          </button>
        ))}
      </FilterGroup>

      {mode !== "practice" &&
        (puzzle === null || !day ? (
          // The guess board drawn in skeletons, at its height once loaded: no jump below it.
          <GameSkeleton label={t("pages.mlbbdleUI.loading")} clues={1} className="min-h-[17rem] sm:min-h-[12rem]" />
        ) : puzzle === "error" ? (
          <DexNotice role="alert" tone="error" title={t("dexStates.errorTitle")}>
            <p>{t("pages.mlbbdleUI.loadError")}</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className={cn(secondaryButton, "mt-3")}>
              {t("pages.mlbbdleUI.retry")}
            </button>
          </DexNotice>
        ) : (
          <DailyPuzzle
            key={`${puzzle.day}-${mode}`}
            mode={mode}
            puzzle={puzzle}
            guesses={guesses[mode]}
            stats={stats[mode]}
            catalog={catalog}
            onGuess={(slug) => play(mode, slug)}
            winTitleRef={winTitle}
            otherMode={DAILY_MODES.find((m) => m !== mode && !isSolved(m)) ?? null}
            onMode={chooseMode}
            onNewDay={newDay}
          />
        ))}

      {practiceOpened && (
        <div hidden={mode !== "practice"}>
          <Practice catalog={catalog} />
        </div>
      )}
    </div>
  );
}

function DailyPuzzle({
  mode,
  puzzle,
  guesses,
  stats,
  catalog,
  onGuess,
  winTitleRef,
  otherMode,
  onMode,
  onNewDay,
}: {
  mode: DailyMode;
  puzzle: MlbbdlePuzzle;
  guesses: string[];
  stats: StatsQuiz;
  catalog: MlbbdleCatalog;
  onGuess: (slug: string) => void;
  winTitleRef: React.Ref<HTMLHeadingElement>;
  otherMode: DailyMode | null;
  onMode: (m: Mode) => void;
  onNewDay: () => void;
}) {
  const t = useT();
  const language = useLocale();
  const readableDate = new Intl.DateTimeFormat(LOCALE_INTL[language], { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${puzzle.day}T00:00:00Z`),
  );
  const answer = mode === "classic" ? puzzle.classic : puzzle.skill?.answer;
  const target = answer ? catalog.bySlug.get(answer) : undefined;
  const label = t("pages.mlbbdleUI.number", { n: puzzle.number, date: readableDate });

  if (!target) {
    return (
      <p role="status" className="bevel border border-night-700/70 bg-night-900/60 p-5 text-sm text-chalk-300">
        {t("pages.mlbbdleUI.unavailable")}
      </p>
    );
  }
  const found = guesses.includes(target.slug);

  return (
    <div className="space-y-5">
      {mode === "classic" ? (
        <ClassicGame target={target} guesses={guesses} catalog={catalog} onGuess={onGuess} label={label} />
      ) : (
        puzzle.skill && (
          <SkillGame puzzle={puzzle.skill} guesses={guesses} catalog={catalog} onGuess={onGuess} label={label} />
        )
      )}
      {found && (
        <WinPanel
          mode={mode}
          puzzle={puzzle}
          guesses={guesses}
          target={target}
          stats={stats}
          catalog={catalog}
          titleRef={winTitleRef}
          otherMode={otherMode}
          onMode={onMode}
          onNewDay={onNewDay}
        />
      )}
    </div>
  );
}

function WinPanel({
  mode,
  puzzle,
  guesses,
  target,
  stats,
  catalog,
  titleRef,
  otherMode,
  onMode,
  onNewDay,
}: {
  mode: DailyMode;
  puzzle: MlbbdlePuzzle;
  guesses: string[];
  target: MlbbdleHero;
  stats: StatsQuiz;
  catalog: MlbbdleCatalog;
  titleRef: React.Ref<HTMLHeadingElement>;
  otherMode: DailyMode | null;
  onMode: (m: Mode) => void;
  onNewDay: () => void;
}) {
  const t = useT();
  const language = useLocale();
  const [status, setStatus] = useState<"copied" | "shared" | "error" | null>(null);
  const streak = currentStreak(stats, puzzle.day);
  const rows = mode === "classic" ? classicGrid(guesses, target, catalog.bySlug) : [skillGrid(guesses, target.slug)];
  const title = `${t("pages.mlbbdleUI.shareTitle", {
    n: puzzle.number,
    mode: t(`pages.mlbbdleUI.modes.${mode}`),
    guesses: guesses.length,
  })}${streak >= 2 ? ` 🔥${streak}` : ""}`;
  const text = shareText({ title, rows, url: `${site.url}/${language}/mlbbdle` });
  const distribution = Array.from({ length: LAST_BUCKET }, (_, i) => stats.distribution[i + 1] ?? 0);
  const highest = Math.max(1, ...distribution);
  const format = new Intl.NumberFormat(LOCALE_INTL[language], { maximumFractionDigits: 1 });
  const yesterdaySlug = puzzle.yesterday?.[mode];
  const yesterday = yesterdaySlug ? catalog.bySlug.get(yesterdaySlug) : undefined;
  const bucket = Math.min(guesses.length, LAST_BUCKET);

  // The native share sheet helps on mobile; elsewhere the clipboard is enough.
  async function share() {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        setStatus("shared");
        trackShare("MLBBdle", "native");
        return;
      } catch (e) {
        if ((e as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      trackShare("MLBBdle", "clipboard");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="win-panel relative p-4 sm:p-6">
      <div aria-hidden className="game-stage absolute inset-0 shadow-[inset_0_3px_0_var(--color-gold-400)]" />
      <div className="relative">
        <h3 ref={titleRef} tabIndex={-1} className="win-punch display-caps text-[2.2rem] text-gold-400 outline-none sm:text-[3rem]">
          {t("pages.mlbbdleUI.winTitle", { n: guesses.length })}
        </h3>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <WinPortrait icon={target.icon} name={target.name} />
          <div className="min-w-0 flex-1">
            <p className="display-caps text-[2rem] text-chalk-100 sm:text-[2.6rem]">{target.name}</p>
            {mode === "skill" && puzzle.skill && (
              <p className="text-sm text-chalk-300">{t("pages.mlbbdleUI.skillWas", { name: puzzle.skill.name })}</p>
            )}
          </div>
          <Link
            href={`/heroes/${target.slug}`}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-400 transition-colors hover:text-gold-500"
          >
            {t("pages.mlbbdleUI.viewProfile")} →
          </Link>
        </div>

        {/* Right under the answer: on a phone, below the sharing it went unseen. */}
        <DailyNext from="mlbbdle" day={puzzle.day} className="mt-5" />

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <pre aria-hidden className="overflow-x-auto font-sans text-lg leading-snug tracking-wider sm:text-xl">
              {rows.join("\n")}
            </pre>
            <p className="sr-only">{t("pages.mlbbdleUI.gridSummary", { n: guesses.length })}</p>
          </div>
          <div className="flex-1 space-y-3">
            <button type="button" onClick={share} className={cn(primaryButton, "w-full sm:w-auto")}>
              <Share2 size={16} aria-hidden />
              {t("pages.mlbbdleUI.share")}
            </button>
            <p aria-live="polite" className="min-h-5 text-sm">
              {status && (
                <Flash tone={status === "error" ? "error" : "ok"}>
                  {status === "copied" ? t("pages.mlbbdleUI.copied") : status === "shared" ? t("pages.mlbbdleUI.shared") : t("pages.mlbbdleUI.copyError")}
                </Flash>
              )}
            </p>
            <ShareImageButton
              card={{
                kind: "mlbbdle",
                mode,
                number: puzzle.number,
                guesses: guesses.length,
                rows: mode === "classic" ? cellsFromEmoji(rows) : [],
                streak,
              }}
              name="MLBBdle"
              url={`${site.url}/${language}/mlbbdle`}
            />
            <NextPuzzle day={puzzle.day} onNewDay={onNewDay} />
            <div className="flex flex-wrap gap-2">
              {otherMode && (
                <button type="button" onClick={() => onMode(otherMode)} className={secondaryButton}>
                  {t("pages.mlbbdleUI.playMode", { mode: t(`pages.mlbbdleUI.modes.${otherMode}`) })} →
                </button>
              )}
              <button type="button" onClick={() => onMode("practice")} className={secondaryButton}>
                {t("pages.mlbbdleUI.practiseMore")} →
              </button>
            </div>
          </div>
        </div>

        {yesterday && (
          <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-chalk-300">
            <span>{t("pages.mlbbdleUI.yesterday")}</span>
            <HeroPortrait source={yesterday.icon} name={yesterday.name} size="small" decorative />
            <Link
              href={`/heroes/${yesterday.slug}`}
              className="inline-flex min-h-11 items-center font-semibold text-gold-400 transition-colors hover:text-gold-500"
            >
              {yesterday.name}
            </Link>
          </p>
        )}

        <h4 className="mt-8 text-xs uppercase tracking-wide text-chalk-500">
          {t("pages.mlbbdleUI.statsTitle", { mode: t(`pages.mlbbdleUI.modes.${mode}`) })}
        </h4>
        <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ["played", String(stats.joues)],
              ["streak", String(streak)],
              ["best", String(stats.meilleure)],
              ["average", format.format(averageGuesses(stats))],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="bevel-sm border border-night-700/70 bg-night-950/40 p-3 text-center">
              <dt className="text-[0.7rem] uppercase tracking-wide text-chalk-500">{t(`pages.mlbbdleUI.stats.${key}`)}</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums text-chalk-100">{value}</dd>
            </div>
          ))}
        </dl>

        <h4 className="mt-6 text-xs uppercase tracking-wide text-chalk-500">{t("pages.mlbbdleUI.distribution")}</h4>
        <ol className="mt-2 space-y-1">
          {distribution.map((n, i) => {
            const count = i + 1;
            const countLabel = count === LAST_BUCKET ? `${LAST_BUCKET}+` : String(count);
            return (
              <li key={count} className="flex items-center gap-2 text-xs tabular-nums">
                <span aria-hidden className="w-8 shrink-0 text-right text-chalk-400">
                  {countLabel}
                </span>
                <span aria-hidden className="h-4 flex-1 bg-night-800">
                  <span
                    className={cn("block h-full", count === bucket ? "bg-emerald-600" : "bg-night-600")}
                    style={{ width: `${Math.max(n ? 4 : 0, (n / highest) * 100)}%` }}
                  />
                </span>
                <span aria-hidden className="w-8 shrink-0 text-chalk-300">
                  {n}
                </span>
                <span className="sr-only">{t("pages.mlbbdleUI.distributionRow", { guesses: countLabel, n })}</span>
              </li>
            );
          })}
        </ol>

        <SupportCard placement="MLBBdle" className="mt-8" />
      </div>
    </section>
  );
}

/**
 * The hero found, in a tall bevelled portrait: the reward of the game. The
 * portrait sits beside the icon under the same name; the icon stays the
 * fallback.
 */
function WinPortrait({ icon, name }: { icon: string | null; name: string }) {
  const portrait = icon?.replace(/icone\.webp$/, "portrait.webp");
  if (!portrait || portrait === icon) return <HeroPortrait source={icon} name={name} size="thumb" decorative />;
  return (
    <span aria-hidden className="bevel relative block h-36 w-24 shrink-0 overflow-hidden bg-night-800 sm:h-44 sm:w-28">
      <Image src={portrait} alt="" fill sizes="7rem" className="dex-cheer object-cover object-top" />
    </span>
  );
}

/** Countdown to midnight UTC; once past, the new puzzle starts with one click. */
function NextPuzzle({ day, onNewDay }: { day: string; onNewDay: () => void }) {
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
  if (remaining <= 0) {
    return (
      <button type="button" onClick={onNewDay} className={secondaryButton}>
        {t("pages.mlbbdleUI.newPuzzle")}
      </button>
    );
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  const s = Math.floor(remaining / 1000);
  const time = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  // The text changes every second: kept out of any announced region.
  return (
    <p className="text-sm text-chalk-400">
      {t("pages.mlbbdleUI.next")} <span className="font-semibold tabular-nums text-chalk-100">{time}</span>
    </p>
  );
}

// ─────────────────────────────────────────────────────────────
// Practice
// ─────────────────────────────────────────────────────────────

type Round = { mode: "classic"; target: string } | { mode: "skill"; puzzle: SkillPuzzle };

function Practice({ catalog }: { catalog: MlbbdleCatalog }) {
  const t = useT();
  const language = useLocale();
  const [kind, setKind] = useState<DailyMode>("classic");
  const [skills, setSkills] = useState<Record<string, SkillPuzzle[]> | "error" | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [number, setNumber] = useState(1);
  const [record, setRecord] = useState<PracticeRecord>({ found: 0, guesses: 0, best: null });
  const recent = useRef<string[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage read after mounting
    setRecord(readPractice());
  }, []);

  // The skill pool is only fetched the first time skill practice is opened.
  useEffect(() => {
    if (kind !== "skill" || skills !== null) return;
    let active = true;
    loadPool(language).then(
      (pool) => {
        if (!active) return;
        setSkills(
          Object.fromEntries(
            Object.entries(pool.competences).map(([slug, list]) => [
              slug,
              list.map((c) => ({ answer: slug, name: c.nom, icon: c.icone, excerpt: c.extrait })),
            ]),
          ),
        );
      },
      () => active && setSkills("error"),
    );
    return () => {
      active = false;
    };
  }, [kind, skills, language]);

  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    title.current?.focus();
  }, [number]);

  function draw(m: DailyMode): Round | null {
    if (m === "classic") {
      const target = drawRandom(catalog.heroes.map((h) => h.slug), recent.current);
      return target ? { mode: m, target } : null;
    }
    if (!skills || skills === "error") return null;
    const slug = drawRandom(
      Object.keys(skills).filter((s) => catalog.bySlug.has(s)),
      recent.current,
    );
    const list = slug ? skills[slug] : [];
    return list.length ? { mode: m, puzzle: list[Math.floor(Math.random() * list.length)] } : null;
  }

  // The first round of a kind is drawn as soon as its data is there.
  const current = round && round.mode === kind ? round : null;
  const ready = kind === "classic" || (skills !== null && skills !== "error");
  useEffect(() => {
    if (current || !ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random draw, after mounting only
    setRound(draw(kind));
    setGuesses([]);
    setRevealed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- draw only changes with data already tracked
  }, [current, ready, kind]);

  const answer = current ? (current.mode === "classic" ? current.target : current.puzzle.answer) : null;
  const target = answer ? catalog.bySlug.get(answer) : undefined;
  const found = answer !== null && guesses.includes(answer);
  const finished = found || revealed;

  function play(slug: string) {
    if (!answer || finished || guesses.includes(slug)) return;
    const next = [...guesses, slug];
    setGuesses(next);
    if (slug !== answer) return;
    const r: PracticeRecord = {
      found: record.found + 1,
      guesses: record.guesses + next.length,
      best: record.best === null ? next.length : Math.min(record.best, next.length),
    };
    setRecord(r);
    writePractice(r);
  }

  function nextRound() {
    if (answer) recent.current = [answer, ...recent.current].slice(0, 30);
    shouldFocus.current = true;
    setRound(draw(kind));
    setGuesses([]);
    setRevealed(false);
    setNumber((n) => n + 1);
  }

  const format = new Intl.NumberFormat(LOCALE_INTL[language], { maximumFractionDigits: 1 });
  const label = t("pages.mlbbdleUI.practiceNumber", { n: number });

  return (
    <div className="space-y-5">
      <FilterGroup legend={t("pages.mlbbdleUI.practiceType")} widthLegend="" className="gap-1.5">
        {DAILY_MODES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={kind === m}
            onClick={() => setKind(m)}
            className={cn(classesChip(kind === m), "min-h-11")}
          >
            {t(`pages.mlbbdleUI.modes.${m}`)}
          </button>
        ))}
      </FilterGroup>

      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-chalk-500">{t("pages.mlbbdleUI.practiceFound")}</dt>
          <dd className="font-semibold tabular-nums text-chalk-100">{record.found}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-chalk-500">{t("pages.mlbbdleUI.stats.average")}</dt>
          <dd className="font-semibold tabular-nums text-chalk-100">
            {record.found ? format.format(record.guesses / record.found) : "—"}
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-chalk-500">{t("pages.mlbbdleUI.practiceBest")}</dt>
          <dd className="font-semibold tabular-nums text-gold-400">{record.best ?? "—"}</dd>
        </div>
      </dl>

      {kind === "skill" && skills === "error" ? (
        <DexNotice role="alert" tone="error" title={t("dexStates.errorTitle")}>
          <p>{t("pages.mlbbdleUI.loadError")}</p>
          <button type="button" onClick={() => setSkills(null)} className={cn(secondaryButton, "mt-3")}>
            {t("pages.mlbbdleUI.retry")}
          </button>
        </DexNotice>
      ) : !current || !target ? (
        <GameSkeleton label={t("pages.mlbbdleUI.loading")} clues={1} />
      ) : (
        <>
          {current.mode === "classic" ? (
            <ClassicGame
              key={number}
              target={target}
              guesses={guesses}
              catalog={catalog}
              onGuess={play}
              label={label}
              question={t("pages.mlbbdleUI.practiceQuestion")}
              over={revealed}
              titleRef={title}
            />
          ) : (
            <SkillGame
              key={number}
              puzzle={current.puzzle}
              guesses={guesses}
              catalog={catalog}
              onGuess={play}
              label={label}
              over={revealed}
              titleRef={title}
            />
          )}

          {finished && (
            <div
              className={cn(
                "bevel flex flex-wrap items-center gap-4 border p-4",
                found ? "border-emerald-500/60 bg-emerald-500/10" : "border-blood-500/50 bg-blood-500/10",
              )}
            >
              <HeroPortrait source={target.icon} name={target.name} size="thumb" decorative />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-semibold", found ? "text-emerald-300" : "text-blood-500")}>
                  {found ? t("pages.mlbbdleUI.winTitle", { n: guesses.length }) : t("pages.mlbbdleUI.answerWas")}
                </p>
                <p className="font-heading text-xl font-bold text-chalk-100">{target.name}</p>
              </div>
              <Link
                href={`/heroes/${target.slug}`}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-400 transition-colors hover:text-gold-500"
              >
                {t("pages.mlbbdleUI.viewProfile")} →
              </Link>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {!finished && (
              <button type="button" onClick={() => setRevealed(true)} className={secondaryButton}>
                <Eye size={15} aria-hidden />
                {t("pages.mlbbdleUI.reveal")}
              </button>
            )}
            <button type="button" onClick={nextRound} className={finished ? primaryButton : secondaryButton}>
              {finished ? <Dices size={16} aria-hidden /> : <SkipForward size={15} aria-hidden />}
              {t(finished ? "pages.mlbbdleUI.newHero" : "pages.mlbbdleUI.skip")}
            </button>
          </div>
          <p aria-live="polite" className="sr-only">
            {revealed ? `${t("pages.mlbbdleUI.answerWas")} ${target.name}` : ""}
          </p>
        </>
      )}
    </div>
  );
}
