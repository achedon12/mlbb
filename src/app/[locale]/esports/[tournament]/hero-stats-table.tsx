"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import { useLocale, useT } from "@/i18n/provider";
import { heroIcon } from "@/lib/statistics-table";
import { cn } from "@/lib/utils";

export interface HeroStatRow {
  slug: string;
  name: string;
  picks: number;
  bans: number;
  /** In %, one decimal. */
  presence: number;
  wins: number;
  losses: number;
  /** In %, one decimal; `null` without a pick. */
  winRate: number | null;
}

type Column = "hero" | "picks" | "bans" | "presence" | "wins" | "losses" | "winRate";
const NUMERIC: Exclude<Column, "hero">[] = ["picks", "bans", "presence", "wins", "losses", "winRate"];
/**
 * Columns a phone keeps, as the standings do: presence and win rate. Picks
 * and bans move under the hero's name; wins and losses (the win rate says
 * them) are left out. 360 px wide, no sideways scroll.
 */
const ON_PHONES = new Set<Column>(["hero", "presence", "winRate"]);
const cell = (c: Column) => cn("px-2 py-1.5 text-right group-hover:bg-night-800 sm:px-3", !ON_PHONES.has(c) && "max-sm:hidden");

/** Rows whose icon loads right away: the first screen. */
const FIRST_ROWS = 8;

/**
 * Rows shown before the reader asks for the rest. A tournament draws up to a
 * hundred heroes: the full table made 110 KB of HTML, most of it heroes
 * picked once or twice.
 */
const SHOWN_ROWS = 20;

/**
 * Hero statistics of a tournament, sortable by any column.
 *
 * The server renders the first rows in the default order (presence); the
 * others follow on request. Sorting reorders the whole list, with no
 * request: the rows are all in the page's payload.
 */
export function HeroStatsTable({ rows, name }: { rows: HeroStatRow[]; name: string }) {
  const t = useT();
  const locale = useLocale();
  const [sort, setSort] = useState<{ column: Column; descending: boolean }>({ column: "presence", descending: true });
  const [all, setAll] = useState(false);
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    [locale],
  );

  const sorted = useMemo(() => {
    const byName = (a: HeroStatRow, b: HeroStatRow) => a.name.localeCompare(b.name, locale);
    return [...rows].sort((a, b) => {
      // A hero never picked has no win rate: always last, whatever the order.
      const c =
        sort.column === "hero" ? byName(a, b) : (a[sort.column] ?? -1) - (b[sort.column] ?? -1);
      return (sort.descending ? -c : c) || byName(a, b);
    });
  }, [rows, sort, locale]);

  const onSort = (column: Column) =>
    setSort((s) => (s.column === column ? { column, descending: !s.descending } : { column, descending: column !== "hero" }));

  const shown = all ? sorted : sorted.slice(0, SHOWN_ROWS);

  return (
    <div>
      <div className="bevel relative overflow-x-auto bg-night-900">
        <table className="w-full border-collapse text-sm tabular-nums sm:min-w-[36rem]">
          <caption className="sr-only">{t("pages.esportsUI.caption", { name })}</caption>
          <thead className="bg-night-800 font-heading text-sm text-chalk-400">
            <tr>
              <SortHeader column="hero" sort={sort} onSort={onSort} className="sticky left-0 z-10 bg-night-800 text-left">
                {t("pages.esportsUI.hero")}
              </SortHeader>
              {NUMERIC.map((c) => (
                <SortHeader key={c} column={c} sort={sort} onSort={onSort} className={cn("text-right", !ON_PHONES.has(c) && "max-sm:hidden")}>
                  {t(`pages.esportsUI.${c}`)}
                </SortHeader>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.slug} className="group border-t border-night-800">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-night-900 px-2 py-1.5 text-left font-normal group-hover:bg-night-800 max-sm:w-full sm:w-44 sm:max-w-44 sm:px-3"
                >
                  <Link href={`/heroes/${r.slug}`} prefetch={false} className="flex min-w-0 items-center gap-2.5">
                    <LightImage
                      src={heroIcon(r.slug)}
                      alt=""
                      width={28}
                      height={28}
                      immediate={i < FIRST_ROWS}
                      className="bevel-sm size-7 shrink-0 bg-night-800 object-cover"
                    />
                    {/* On a phone, the name's width is bounded so it truncates rather than widen the table. */}
                    <span className="min-w-0 max-sm:max-w-[calc(100vw-14.5rem)]">
                      <b className="block truncate font-heading font-bold text-chalk-100 transition-colors group-hover:text-gold-400">
                        {r.name}
                      </b>
                      <span className="block truncate text-xs text-chalk-400 sm:hidden">
                        {t("pages.esportsUI.picks")} {r.picks} · {t("pages.esportsUI.bans")} {r.bans}
                      </span>
                    </span>
                  </Link>
                </th>
                <td className={cn(cell("picks"), "text-chalk-100")}>{r.picks}</td>
                <td className={cn(cell("bans"), "text-chalk-100")}>{r.bans}</td>
                <td className={cn(cell("presence"), "font-semibold text-gold-400")}>{percent.format(r.presence / 100)}</td>
                <td className={cn(cell("wins"), "text-chalk-300")}>{r.wins}</td>
                <td className={cn(cell("losses"), "text-chalk-300")}>{r.losses}</td>
                <td className={cn(cell("winRate"), "text-chalk-100")}>
                  {r.winRate === null ? (
                    <>
                      <span aria-hidden>—</span>
                      <span className="sr-only">{t("pages.esportsUI.noPick")}</span>
                    </>
                  ) : (
                    percent.format(r.winRate / 100)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > SHOWN_ROWS && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="btn btn-secondary btn-sm mt-4"
        >
          {all ? t("pages.esportsUI.showFewer") : t("pages.esportsUI.showAll", { n: rows.length })}
        </button>
      )}
    </div>
  );
}

/** Sortable header: the button carries the action, `aria-sort` announces the order. */
function SortHeader({
  column,
  sort,
  onSort,
  className,
  children,
}: {
  column: Column;
  sort: { column: Column; descending: boolean };
  onSort: (c: Column) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const active = sort.column === column;
  const Icon = !active ? ArrowUpDown : sort.descending ? ArrowDown : ArrowUp;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}
      className={cn("px-2 py-2 font-medium sm:px-3", className)}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          // A long label ("Taux de victoire") takes two lines on a phone rather than the width.
          "inline-flex items-center gap-1 font-bold uppercase transition-colors hover:text-gold-400 max-sm:text-xs sm:whitespace-nowrap",
          active && "text-gold-400",
        )}
      >
        {children}
        <Icon size={12} aria-hidden className={active ? undefined : "opacity-40"} />
      </button>
    </th>
  );
}
