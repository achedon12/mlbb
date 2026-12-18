"use client";

import { Coins } from "lucide-react";
import { DailyGameFrame, DailyGameLabel, DailyGameResult, primaryButton, type DailyGame } from "@/components/daily-game";
import { LightImage } from "@/components/light-image";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import { GOLD_ATTEMPTS, GOLD_PICKS, goldGap, goldRight, goldRows, type ExactGoldPuzzle } from "@/lib/daily-games";
import { cn } from "@/lib/utils";

export interface ExactGoldProps {
  /** Name and icon of every item, by slug. */
  items: Record<string, { name: string; icon: string | null }>;
}

interface GoldState {
  picks: string[];
  attempts: string[][];
}
const INITIAL: GoldState = { picks: [], attempts: [] };

export function ExactGold(props: ExactGoldProps) {
  return (
    <DailyGameFrame<ExactGoldPuzzle, GoldState> id="exact-gold" initial={INITIAL}>
      {(game) => <Board game={game} {...props} />}
    </DailyGameFrame>
  );
}

function Board({ game, items }: { game: DailyGame<ExactGoldPuzzle, GoldState> } & ExactGoldProps) {
  const t = useT();
  const format = new Intl.NumberFormat(LOCALE_INTL[useLocale()]);
  const { puzzle, state, done } = game;
  const { picks, attempts } = state;
  const key = (list: string[]) => [...list].sort().join();
  const full = picks.length === GOLD_PICKS;
  const tried = attempts.some((a) => key(a) === key(picks));
  const won = attempts.length > 0 && goldGap(puzzle, attempts.at(-1)!) === 0;
  // A price once paid is no secret: shown on the counter so the next attempts can be worked out.
  const paid = new Set(attempts.flat());

  const toggle = (slug: string) =>
    picks.includes(slug)
      ? game.play({ ...state, picks: picks.filter((p) => p !== slug) })
      : !full && game.play({ ...state, picks: [...picks, slug] });

  function submit() {
    const next = { picks, attempts: [...attempts, picks] };
    if (goldGap(puzzle, picks) === 0) game.finish(next, next.attempts.length);
    else if (next.attempts.length >= GOLD_ATTEMPTS) game.finish(next, 0);
    else game.play(next);
  }

  const verdict = (attempt: string[]) => {
    const gap = goldGap(puzzle, attempt);
    if (gap === 0) return t("pages.exactGold.exact");
    return t(gap > 0 ? "pages.exactGold.over" : "pages.exactGold.under", { n: format.format(Math.abs(gap)) });
  };
  const right = (attempt: string[]) => t("pages.exactGold.right", { n: goldRight(puzzle, attempt), max: GOLD_PICKS });

  return (
    <div>
      <DailyGameLabel game={game} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <p className="flex items-center gap-3">
          <Coins size={32} aria-hidden className="text-gold-400" />
          <span>
            <span className="block text-xs uppercase tracking-wide text-chalk-400">{t("pages.exactGold.budget")}</span>
            <span className="display-caps block text-[2.6rem] leading-none tabular-nums text-gold-400 sm:text-[3.4rem]">{format.format(puzzle.budget)}</span>
          </span>
        </p>
        <p className="text-sm text-chalk-400">{t(`pages.exactGold.themes.${puzzle.theme}`)}</p>
      </div>

      <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
        {puzzle.items.map(({ slug, price }) => {
          const item = items[slug];
          const picked = picks.includes(slug);
          const answer = done && puzzle.answer.includes(slug);
          return (
            <li key={slug}>
              <button
                type="button"
                aria-pressed={picked}
                disabled={done || (full && !picked)}
                onClick={() => toggle(slug)}
                className={cn(
                  "bevel-sm flex h-full w-full flex-col items-center gap-1.5 border p-2 text-center transition-colors sm:p-3",
                  answer
                    ? "border-emerald-500 bg-emerald-900/30"
                    : picked
                      ? "border-gold-400 bg-gold-400/10"
                      : "border-night-700/70 bg-night-900/60 enabled:hover:border-gold-500",
                  full && !picked && !done && "opacity-50",
                )}
              >
                {item?.icon && <LightImage src={item.icon} alt="" width={56} height={56} className="size-12 rounded-full sm:size-14" />}
                <span className="text-xs font-semibold leading-tight text-chalk-100 sm:text-sm">{item?.name ?? slug}</span>
                {(done || paid.has(slug)) && <span className="text-xs tabular-nums text-gold-400">{format.format(price)}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {!done && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={submit} disabled={!full || tried} className={cn(primaryButton, "max-sm:w-full")}>
            {t("pages.exactGold.submit", { n: picks.length, max: GOLD_PICKS })}
          </button>
          <p className="text-sm tabular-nums text-chalk-400">{t("pages.dailyGame.attempt", { n: attempts.length + 1, max: GOLD_ATTEMPTS })}</p>
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {attempts.length > 0 && `${verdict(attempts.at(-1)!)} · ${right(attempts.at(-1)!)}`}
      </p>
      {attempts.length > 0 && (
        <ol aria-label={t("pages.exactGold.attempts")} className="mt-5 max-w-xl space-y-2">
          {attempts.map((attempt, i) => {
            const gap = goldGap(puzzle, attempt);
            return (
              <li key={i} className="bevel-sm flex items-center gap-3 border border-night-700/70 bg-night-900/60 p-2">
                <span className="flex shrink-0 gap-1">
                  {attempt.map((slug) =>
                    items[slug]?.icon ? (
                      <LightImage key={slug} src={items[slug].icon} alt={items[slug].name} width={36} height={36} className="size-9 rounded-full" />
                    ) : null,
                  )}
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-sm font-semibold tabular-nums", gap === 0 ? "text-emerald-400" : gap > 0 ? "text-red-400" : "text-azure-400")}>
                    {verdict(attempt)}
                  </span>
                  {gap !== 0 && <span className="block text-xs tabular-nums text-chalk-400">{right(attempt)}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {done && (
        <DailyGameResult
          game={game}
          won={won}
          title={t(won ? "pages.exactGold.won" : "pages.exactGold.lost")}
          shareTitle={`${won ? attempts.length : "X"}/${GOLD_ATTEMPTS}`}
          rows={goldRows(puzzle, attempts)}
        />
      )}
    </div>
  );
}
