"use client";

import { useState } from "react";
import { Ban, Check, X } from "lucide-react";
import { DailyGameFrame, DailyGameLabel, DailyGameResult, secondaryButton, type DailyGame } from "@/components/daily-game";
import { GuessField } from "@/components/guess-field";
import { HeroPortrait } from "@/components/hero-portrait";
import { useT } from "@/i18n/provider";
import type { T } from "@/i18n/t";
import { EMPTY_GRID, pickBanRight, pickBanRows, pickBanScore, type PickBanGrid, type PickBanPuzzle } from "@/lib/daily-games";
import type { MlbbdleHero } from "@/lib/mlbbdle";
import { cn } from "@/lib/utils";

/**
 * Pick & Ban: nine cells, three lanes by three criteria, nine different
 * heroes, five banned. One try per cell: a wrong hero closes it.
 */
export interface PickBanProps {
  heroes: MlbbdleHero[];
  /** MLBBdle roster labels, under `<field>.<key>`. */
  labels: Record<string, string>;
}

export function PickBan(props: PickBanProps) {
  return (
    <DailyGameFrame<PickBanPuzzle, PickBanGrid> id="pick-ban" initial={EMPTY_GRID}>
      {(game) => <Board game={game} {...props} />}
    </DailyGameFrame>
  );
}

function criterionLabel(t: T, labels: Record<string, string>, criterion: string) {
  const [field, key] = criterion.split(".");
  return field === "since" || field === "until" ? t(`pages.pickBan.${field}`, { year: key }) : (labels[criterion] ?? key);
}

/** What the criterion is about ("Damage"); null for a year, whose label says it all. */
function criterionField(t: T, criterion: string): string | null {
  const field = criterion.split(".")[0];
  return field === "since" || field === "until" ? null : t(`pages.mlbbdleUI.columns.${field}`);
}

/** What the hero has in that column: said after a mistake. */
function valueOf(hero: MlbbdleHero, labels: Record<string, string>, criterion: string): string {
  const field = criterion.split(".")[0];
  if (field === "since" || field === "until") return String(hero.year ?? "?");
  if (field === "roles") return hero.roles.map((r) => labels[`roles.${r}`]).join(", ");
  const key = hero[field as "gender" | "region" | "resource" | "damage" | "range"];
  return key ? (labels[`${field}.${key}`] ?? key) : "?";
}

function Board({ game, heroes, labels }: { game: DailyGame<PickBanPuzzle, PickBanGrid> } & PickBanProps) {
  const t = useT();
  const { puzzle, state: grid, done } = game;
  const bySlug = new Map(heroes.map((h) => [h.slug, h]));
  const [selected, setSelected] = useState<number | null>(null);
  const [last, setLast] = useState<number | null>(null);
  const cell = done ? null : selected !== null && grid[selected] === null ? selected : grid.indexOf(null);
  const score = pickBanScore(puzzle, grid);
  const left = grid.filter((g) => g === null).length;
  const placeOf = (i: number) => {
    const criterion = puzzle.criteria[i % 3];
    const column = [criterionField(t, criterion), criterionLabel(t, labels, criterion)].filter(Boolean).join(": ");
    return `${t(`lanes.${puzzle.lanes[Math.floor(i / 3)]}`)} × ${column}`;
  };

  function choose(slug: string) {
    if (cell === null || cell < 0) return;
    const next = grid.map((g, i) => (i === cell ? slug : g));
    setLast(cell);
    setSelected(null);
    if (next.includes(null)) game.play(next);
    else game.finish(next, pickBanScore(puzzle, next));
  }

  const lastHero = last !== null ? bySlug.get(grid[last] ?? "") : undefined;

  return (
    <div>
      <DailyGameLabel game={game} />
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-chalk-200">
          <Ban size={15} aria-hidden className="text-red-400" />
          {t("pages.pickBan.banned")}
        </p>
        <ul className="flex flex-wrap gap-2">
          {puzzle.bans.map((slug) => {
            const name = bySlug.get(slug)?.name ?? slug;
            return (
              <li key={slug} className="flex items-center gap-1.5 text-xs text-chalk-300">
                <HeroPortrait source={bySlug.get(slug)?.icon ?? null} name={name} size="small" decorative className="grayscale" />
                {name}
              </li>
            );
          })}
        </ul>
      </div>

      <table className="mt-5 w-full max-w-2xl table-fixed border-separate border-spacing-1 sm:border-spacing-2">
        <caption className="sr-only">{t("pages.pickBan.caption")}</caption>
        <thead>
          <tr>
            <td className="w-[19%]" />
            {puzzle.criteria.map((c) => (
              <th key={c} scope="col" className="hyphens-auto break-words px-0.5 pb-1 align-bottom text-xs font-semibold leading-tight text-chalk-100 sm:text-sm">
                {criterionField(t, c) && <span className="block text-[0.7rem] font-normal text-chalk-400 sm:text-xs">{criterionField(t, c)}</span>}
                {criterionLabel(t, labels, c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {puzzle.lanes.map((lane, row) => (
            <tr key={lane}>
              <th scope="row" className="break-words pr-1 text-left text-xs font-semibold text-chalk-100 sm:text-sm">
                {t(`lanes.${lane}`)}
              </th>
              {puzzle.criteria.map((c, column) => {
                const i = row * 3 + column;
                const played = grid[i];
                const right = pickBanRight(puzzle, grid, i);
                const hero = bySlug.get((done && !right ? puzzle.solution[i] : played) ?? "");
                return (
                  <td key={c} className="p-0">
                    {played === null && !done ? (
                      <button
                        type="button"
                        onClick={() => setSelected(i)}
                        aria-pressed={cell === i}
                        aria-label={placeOf(i)}
                        className={cn(
                          "bevel-sm grid aspect-square w-full place-items-center border text-2xl transition-colors",
                          cell === i
                            ? "border-gold-400 bg-gold-400/15 text-gold-400"
                            : "border-night-600 bg-night-900 text-chalk-500 hover:border-gold-500 hover:text-gold-400",
                        )}
                      >
                        <span aria-hidden>+</span>
                      </button>
                    ) : (
                      <div
                        className={cn(
                          "bevel-sm relative aspect-square w-full overflow-hidden border-2 bg-night-900",
                          right ? "border-emerald-500" : "border-red-500",
                        )}
                      >
                        {hero && (
                          <HeroPortrait
                            source={hero.icon}
                            name={hero.name}
                            size="sheet"
                            decorative
                            className={cn("size-full", !right && !done && "opacity-40 grayscale")}
                          />
                        )}
                        <span className="absolute inset-x-0 bottom-0 truncate bg-night-950/85 px-1 py-0.5 text-center text-[0.65rem] font-semibold text-white sm:text-xs">
                          {hero?.name}
                        </span>
                        <span className={cn("absolute right-0 top-0 p-0.5 text-white", right ? "bg-emerald-700" : "bg-red-700")}>
                          {right ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}
                          <span className="sr-only">{t(right ? "pages.pickBan.right" : "pages.pickBan.wrong")}</span>
                        </span>
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <p aria-live="polite" className="mt-3 min-h-6 text-sm text-chalk-300">
        {lastHero &&
          last !== null &&
          (pickBanRight(puzzle, grid, last)
            ? t("pages.pickBan.goodPick", { name: lastHero.name })
            : t("pages.pickBan.badPick", {
                name: lastHero.name,
                lanes: lastHero.lanes.map((l) => t(`lanes.${l}`)).join(", "),
                value: valueOf(lastHero, labels, puzzle.criteria[last % 3]),
              }))}
      </p>

      {cell !== null && cell >= 0 && (
        <div className="mt-3 max-w-2xl">
          <p className="mb-2 font-heading text-lg font-bold text-chalk-100">{placeOf(cell)}</p>
          <GuessField
            options={heroes}
            excluded={new Set([...puzzle.bans, ...grid.filter((g): g is string => Boolean(g))])}
            label={t("pages.pickBan.input")}
            none={t("pages.pickBan.noResult")}
            onChoose={choose}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm tabular-nums text-chalk-400">{t("pages.pickBan.left", { score, left })}</p>
            {left < 9 && (
              <button type="button" onClick={() => game.finish(grid.map((g) => g ?? ""), score)} className={secondaryButton}>
                {t("pages.pickBan.stop")}
              </button>
            )}
          </div>
        </div>
      )}

      {done && (
        <DailyGameResult
          game={game}
          won={score >= 5}
          title={score === 9 ? t("pages.pickBan.perfect") : t("pages.pickBan.result", { score })}
          shareTitle={`${score}/9`}
          rows={pickBanRows(puzzle, grid)}
        >
          {score < 9 && <p className="text-sm text-chalk-300">{t("pages.pickBan.solution")}</p>}
        </DailyGameResult>
      )}
    </div>
  );
}
