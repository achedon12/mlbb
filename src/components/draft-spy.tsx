"use client";

import { useState } from "react";
import { Check, Clock3, Equal, Hash, MapPin } from "lucide-react";
import { DailyGameFrame, DailyGameLabel, DailyGameResult, primaryButton, type DailyGame } from "@/components/daily-game";
import { HeroPortrait } from "@/components/hero-portrait";
import { useT } from "@/i18n/provider";
import type { T } from "@/i18n/t";
import { SPY_ATTEMPTS, spyRight, spyRows, type DraftSpyPuzzle, type SpyClue } from "@/lib/daily-games";
import type { MlbbdleHero } from "@/lib/mlbbdle";
import { cn } from "@/lib/utils";

/**
 * Draft Spy: three suspects per lane and a few clues; a single team fits
 * them all. A tap picks the suspect of a lane, whose traits are shown under
 * the portrait: nothing has to be known by heart.
 */
export interface DraftSpyProps {
  heroes: MlbbdleHero[];
  labels: Record<string, string>;
}

interface SpyState {
  /** Suspect picked in each lane. */
  picks: (string | null)[];
  attempts: string[][];
}
const INITIAL: SpyState = { picks: [null, null, null, null, null], attempts: [] };

/** The traits the clues may ask about, in the order shown. */
const SHOWN = ["gender", "roles", "region", "resource", "damage", "range"] as const;

export function DraftSpy(props: DraftSpyProps) {
  return (
    <DailyGameFrame<DraftSpyPuzzle, SpyState> id="draft-spy" initial={INITIAL}>
      {(game) => <Board game={game} {...props} />}
    </DailyGameFrame>
  );
}

const ICONS = { count: Hash, is: MapPin, same: Equal, before: Clock3 };

function clueText(t: T, labels: Record<string, string>, p: DraftSpyPuzzle, clue: SpyClue): string {
  const lane = (i: number) => t(`lanes.${p.lanes[i]}`);
  const field = (trait: string) => t(`pages.mlbbdleUI.columns.${trait.split(".")[0]}`);
  switch (clue.kind) {
    case "count":
      return t(clue.n === 0 ? "pages.draftSpy.clues.none" : "pages.draftSpy.clues.count", { n: clue.n, field: field(clue.trait), value: labels[clue.trait] ?? clue.trait });
    case "is":
      return t("pages.draftSpy.clues.is", { lane: lane(clue.lane), field: field(clue.trait), value: labels[clue.trait] ?? clue.trait });
    case "same":
      return t("pages.draftSpy.clues.same", { a: lane(clue.lanes[0]), b: lane(clue.lanes[1]), field: field(clue.field) });
    case "before":
      return t("pages.draftSpy.clues.before", { a: lane(clue.lanes[0]), b: lane(clue.lanes[1]) });
  }
}

function Board({ game, heroes, labels }: { game: DailyGame<DraftSpyPuzzle, SpyState> } & DraftSpyProps) {
  const t = useT();
  const { puzzle, state, done } = game;
  const bySlug = new Map(heroes.map((h) => [h.slug, h]));
  // Suspects crossed out and clues ticked: notes for the player, gone with the page.
  const [ticked, setTicked] = useState<number[]>([]);
  const { picks, attempts } = state;
  const complete = picks.every(Boolean);
  const tried = attempts.some((a) => a.join() === picks.join());
  const won = attempts.length > 0 && spyRight(puzzle, attempts.at(-1)!) === 5;

  function submit() {
    const next = { picks, attempts: [...attempts, picks as string[]] };
    const right = spyRight(puzzle, picks as string[]) === 5;
    if (right) game.finish(next, next.attempts.length);
    else if (next.attempts.length >= SPY_ATTEMPTS) game.finish(next, 0);
    else game.play(next);
  }

  const facts = (h: MlbbdleHero) =>
    [
      ...SHOWN.map((f) => (f === "roles" ? h.roles.map((r) => labels[`roles.${r}`]).join(", ") : h[f] ? labels[`${f}.${h[f]}`] : null)),
      h.year ? String(h.year) : null,
    ].filter(Boolean);

  return (
    <div>
      <DailyGameLabel game={game} />
      <section aria-labelledby={`spy-clues-${game.practice ?? "day"}`} className="bevel mt-3 border border-night-700/70 bg-night-900/60 p-4 sm:p-5">
        <h2 id={`spy-clues-${game.practice ?? "day"}`} className="font-heading text-lg font-bold text-chalk-100">
          {t("pages.draftSpy.cluesTitle")}
        </h2>
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {puzzle.clues.map((clue, i) => {
            const Icon = ICONS[clue.kind];
            const off = ticked.includes(i);
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={off}
                  onClick={() => setTicked(off ? ticked.filter((x) => x !== i) : [...ticked, i])}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-2.5 px-2 py-1.5 text-left text-sm transition-colors hover:bg-night-800/70",
                    off ? "text-chalk-500 line-through" : "text-chalk-200",
                  )}
                >
                  <Icon size={16} aria-hidden className={cn("shrink-0", off ? "text-chalk-500" : "text-gold-400")} />
                  {clueText(t, labels, puzzle, clue)}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-5 space-y-5">
        {puzzle.lanes.map((lane, row) => (
          <fieldset key={lane}>
            <legend className="mb-2 font-heading text-base font-bold text-chalk-100">{t(`lanes.${lane}`)}</legend>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
              {puzzle.suspects[row].map((slug) => {
                const h = bySlug.get(slug);
                if (!h) return null;
                const picked = picks[row] === slug;
                const answer = done && puzzle.answer[row] === slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    aria-pressed={picked}
                    disabled={done}
                    onClick={() => game.play({ ...state, picks: picks.map((p, i) => (i === row ? (picked ? null : slug) : p)) })}
                    className={cn(
                      "bevel-sm relative flex min-w-0 flex-col gap-1.5 border p-2 text-left transition-colors sm:flex-row sm:gap-3 sm:p-3",
                      answer
                        ? "border-emerald-500 bg-emerald-900/30"
                        : picked
                          ? done
                            ? "border-red-500 bg-red-900/20"
                            : "border-gold-400 bg-gold-400/10"
                          : "border-night-700/70 bg-night-900/60 enabled:hover:border-gold-500",
                      done && !answer && !picked && "opacity-50",
                    )}
                  >
                    <HeroPortrait source={h.icon} name={h.name} size="thumb" decorative className="max-sm:size-11" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-chalk-100">{h.name}</span>
                      <span className="mt-0.5 block break-words text-[0.7rem] leading-snug text-chalk-400 sm:text-xs">{facts(h).join(" · ")}</span>
                    </span>
                    {(picked || answer) && <Check size={16} aria-hidden className={cn("absolute right-1.5 top-1.5", answer ? "text-emerald-400" : "text-gold-400")} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {!done && (
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={submit} disabled={!complete || tried} className={cn(primaryButton, "max-sm:w-full")}>
            {t("pages.draftSpy.submit")}
          </button>
          <p className="text-sm tabular-nums text-chalk-400">{t("pages.dailyGame.attempt", { n: attempts.length + 1, max: SPY_ATTEMPTS })}</p>
        </div>
      )}
      <p aria-live="polite" className="mt-3 min-h-6 text-sm font-semibold text-chalk-200">
        {!done && attempts.length > 0 && t("pages.draftSpy.feedback", { n: spyRight(puzzle, attempts.at(-1)!) })}
      </p>

      {done && (
        <DailyGameResult
          game={game}
          won={won}
          title={t(won ? "pages.draftSpy.won" : "pages.draftSpy.lost")}
          shareTitle={`${won ? attempts.length : "X"}/${SPY_ATTEMPTS}`}
          rows={spyRows(puzzle, attempts)}
        >
          <ul className="flex flex-wrap gap-3">
            {puzzle.answer.map((slug) => {
              const name = bySlug.get(slug)?.name ?? slug;
              return (
                <li key={slug} className="flex items-center gap-2 text-sm font-semibold text-chalk-100">
                  <HeroPortrait source={bySlug.get(slug)?.icon ?? null} name={name} size="icon" decorative />
                  {name}
                </li>
              );
            })}
          </ul>
        </DailyGameResult>
      )}
    </div>
  );
}
