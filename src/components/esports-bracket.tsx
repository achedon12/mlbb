import type { CSSProperties } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { TeamCrest } from "@/components/esports-broadcast";
import { labelText, roundParts } from "@/components/esports-parts";
import { TeamNameLink } from "@/components/esports-pro";
import { RoundTabs, type RoundTab } from "@/components/esports-round-tabs";
import { MatchTime } from "@/components/esports-time";
import type { Locale } from "@/i18n/config";
import type { T } from "@/i18n/translations";
import type { Bracket, BracketMatch, Round, Standing } from "@/lib/esports";
import {
  currentIndex,
  isDecided,
  isPlayed,
  layoutBracket,
  roundOrder,
  sectionOf,
  type BracketLayout,
  type SwissRound,
} from "@/lib/esports-view";
import { cn } from "@/lib/utils";

/**
 * The competition itself, drawn like a tournament site: match cards, the
 * elimination bracket with its connectors (the whole tree on a wide screen,
 * round by round on a phone), the Swiss rounds by record and the standings
 * with their zones.
 */

// ─────────────────────────────────────────────────────────────
// Match card
// ─────────────────────────────────────────────────────────────

function placeholderText(t: T, text: string | null): string {
  const seed = /^seed (\d+)$/i.exec(text ?? "");
  return seed ? t("pages.esports.match.seed", { n: seed[1] }) : t("pages.esports.match.tbd");
}

/** Height of a card on the bracket board, in px: a date line and two team rows. */
const CARD_H = 100;
const TOP_LINE = 22;
const TEAM_ROW = 39;

/**
 * One match: when it starts (the visitor's time), both teams with their
 * crests and the score, the winner bold on a gold edge and named for screen
 * readers. `board` is the fixed-height card of the bracket tree; the list
 * card has taller rows (44 px tap targets) and says where the winner goes.
 */
export function MatchCard({
  match: m,
  t,
  locale,
  champion,
  advance,
  board = false,
}: {
  match: BracketMatch;
  t: T;
  locale: Locale;
  champion?: string | null;
  /** Where the winner plays next ("Winner → Upper bracket final"). */
  advance?: string | null;
  board?: boolean;
}) {
  const played = isPlayed(m);
  const side = (i: 0 | 1) => {
    const team = m.teams[i];
    const won = m.winner === i + 1;
    const lost = m.winner !== null && !won;
    return (
      <div
        className={cn(
          "flex items-center gap-2 pl-2 pr-2.5",
          board ? "h-[39px]" : "min-h-11 py-1",
          won && "bg-night-800 shadow-[inset_3px_0_0_var(--color-gold-400)]",
        )}
      >
        {team ? (
          <TeamCrest name={team} size="sm" champion={team === champion} />
        ) : (
          <span aria-hidden className="crest crest-sm opacity-50" style={{ ["--crest" as string]: "var(--color-night-700)" }} />
        )}
        <span className={cn("min-w-0 flex-1 text-sm", won ? "font-bold text-chalk-100" : lost ? "text-chalk-500" : "text-chalk-200")}>
          {team ? (
            <TeamNameLink name={team} className={cn("block truncate", !board && "py-2.5")} />
          ) : (
            <span className="block truncate italic text-chalk-500">{placeholderText(t, m.placeholders[i])}</span>
          )}
          {won && <span className="sr-only"> ({t("pages.esports.match.winner")})</span>}
        </span>
        <span
          className={cn(
            "display-caps w-5 shrink-0 text-right text-xl tabular-nums",
            won ? "text-gold-400" : lost ? "text-chalk-500" : "text-chalk-300",
          )}
        >
          {played && m.score ? m.score[i] : <span aria-hidden>–</span>}
        </span>
      </div>
    );
  };
  return (
    <div className={cn("bevel-sm overflow-hidden bg-night-900 ring-1 ring-inset ring-night-800", board && "h-[100px]")}>
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-2.5 text-[11px] font-medium uppercase tracking-wide text-chalk-500",
          board ? "h-[22px]" : "pb-0.5 pt-1.5",
        )}
      >
        {m.date ? <MatchTime iso={m.date} locale={locale} /> : <span>{t("pages.esports.view.dateTbd")}</span>}
        {!played && <span className="sr-only">{t("pages.esports.view.notPlayed")}</span>}
      </div>
      {side(0)}
      <div aria-hidden className="h-px bg-night-800" />
      {side(1)}
      {advance && (
        <p className={cn("border-t border-night-800 px-2.5 py-1.5 text-xs text-chalk-400", board && "sr-only")}>{advance}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Elimination bracket
// ─────────────────────────────────────────────────────────────

/** Vertical step between two matches of a column, and the room for the headers. */
const ROW = 124;
const HEAD = 48;
/** Gap between two columns, where the connectors run. */
const GAP = 40;

const roundName = (t: T, r: Round, i: number) =>
  labelText(t, r.label, r.title) ?? t("pages.esports.rounds.round", { n: r.number ?? i + 1 });

/** Where the winner of each match goes, as a sentence, by node index. */
function advances(t: T, bracket: Bracket, layout: BracketLayout, crowns: boolean): (string | null)[] {
  return layout.nodes.map((n) => {
    const round = bracket.rounds[n.round];
    if (n.next === null) {
      return crowns && round.label?.kind === "grandFinal" ? t("pages.esports.view.crowned") : null;
    }
    const target = layout.nodes[n.next];
    return t("pages.esports.view.advances", { round: roundName(t, bracket.rounds[target.round], target.round) });
  });
}

function RoundHeading({ t, round, i, lower }: { t: T; round: Round; i: number; lower?: boolean }) {
  const parts = roundParts(t, round.label, round.title);
  return (
    <>
      {parts.side && (
        <span className={cn("block text-[10px] font-semibold uppercase tracking-wide", lower ? "text-chalk-500" : "text-chalk-400")}>
          {parts.side}
        </span>
      )}
      <span className="block truncate font-heading text-sm font-bold uppercase text-gold-400">
        {parts.name ?? t("pages.esports.rounds.round", { n: round.number ?? i + 1 })}
      </span>
    </>
  );
}

/**
 * The whole tree, for a wide screen: one column per round, the lower
 * bracket under the upper one, the grand final at the end; a match sits
 * between the two that feed it and a line leads each winner on, gold once
 * the match is decided. Wider than the page, it scrolls sideways inside its
 * own frame. For screen readers, a list of rounds, each a list of matches.
 */
function BracketBoard({ bracket, t, locale, champion, title, crowns }: BracketProps & { title: string }) {
  const layout = layoutBracket(bracket);
  const { columns: cols } = layout;
  const advance = advances(t, bracket, layout, crowns);
  const top = (y: number) => HEAD + y * ROW;
  const height = top(layout.rows) - (ROW - CARD_H);
  const colLeft = (col: number) => `calc(${col} * 100% / ${cols})`;
  const colRight = (col: number) => `calc(${col + 1} * 100% / ${cols} - ${GAP}px)`;
  const width = `calc(100% / ${cols} - ${GAP}px)`;
  const lowerHeader = layout.lowerTop === null ? null : top(layout.lowerTop) - 44;
  const finals = layout.nodes.filter((n) => n.section === "final").map((n) => n.col);
  const finalCol = finals.length ? Math.min(...finals) : null;
  const hasUpperIn = (col: number) => layout.nodes.some((n) => n.col === col && n.section === "upper");

  // Connectors: out of a card, along the gap, into the next one; decided ones drawn last, over the others.
  const links = layout.nodes
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => n.next !== null)
    .map(({ n, i }) => {
      const target = layout.nodes[n.next!];
      const decided = isDecided(bracket.rounds[n.round].matches[n.match]);
      return { from: n, to: target, decided, key: i };
    })
    .sort((a, b) => Number(a.decided) - Number(b.decided));
  const centre = TOP_LINE + TEAM_ROW;

  return (
    <div
      role="region"
      aria-label={t("pages.esports.view.board", { title })}
      tabIndex={0}
      className="-mx-1 overflow-x-auto px-1 pb-3 [scrollbar-width:thin]"
    >
      <div
        className="relative"
        style={{ height, minWidth: cols * 220, maxWidth: cols * 300 + GAP } as CSSProperties}
      >
        <div aria-hidden>
          {links.map(({ from, to, decided, key }) => {
            const y1 = top(from.y) + centre;
            const y2 = top(to.y) + centre;
            const tone = decided ? "bg-gold-400" : "bg-night-600";
            const mid = `calc(${to.col} * 100% / ${cols} - ${GAP / 2}px)`;
            return (
              <div key={key}>
                <span
                  className={cn("absolute h-0.5", tone)}
                  style={{ left: colRight(from.col), top: y1 - 1, width: `calc(${to.col - from.col - 1} * 100% / ${cols} + ${GAP / 2}px)` }}
                />
                <span
                  className={cn("absolute w-0.5", tone)}
                  style={{ left: `calc(${mid} - 1px)`, top: Math.min(y1, y2) - 1, height: Math.abs(y2 - y1) + 2 }}
                />
                <span className={cn("absolute h-0.5", tone)} style={{ left: mid, top: y2 - 1, width: GAP / 2 }} />
              </div>
            );
          })}
          {lowerHeader !== null && (
            // The line between the two halves stops before the grand final, which sits across it.
            <span
              className="absolute left-0 border-t border-dashed border-night-700"
              style={{ top: lowerHeader - 12, width: finalCol === null ? "100%" : `calc(${finalCol} * 100% / ${cols} - ${GAP}px)` }}
            />
          )}
        </div>
        <ol>
          {bracket.rounds.map((r, ri) => {
            const nodes = layout.nodes.filter((n) => n.round === ri);
            if (nodes.length === 0) return null;
            const section = sectionOf(r);
            const col = nodes[0].col;
            const headTop =
              section === "lower"
                ? lowerHeader!
                : section === "final" && (hasUpperIn(col) || r.label?.kind === "thirdPlace")
                  ? top(nodes[0].y) - 42
                  : 0;
            return (
              <li key={ri}>
                <h4 className="absolute" style={{ left: colLeft(col), top: headTop, width }}>
                  <RoundHeading t={t} round={r} i={ri} lower={section === "lower"} />
                </h4>
                <ul>
                  {nodes.map((n) => (
                    <li key={n.match} className="absolute" style={{ left: colLeft(n.col), top: top(n.y), width }}>
                      <MatchCard
                        match={r.matches[n.match]}
                        t={t}
                        locale={locale}
                        champion={champion}
                        advance={advance[layout.nodes.indexOf(n)]}
                        board
                      />
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

interface BracketProps {
  bracket: Bracket;
  t: T;
  locale: Locale;
  champion: string | null;
  /** The bracket that decides the tournament: its grand final crowns the champion. */
  crowns: boolean;
}

/**
 * For a phone: the rounds in the order they are played, one at a time,
 * opening on the round being played (or the last one once it is over);
 * under each match, where its winner goes.
 */
function BracketRounds({ bracket, t, locale, champion, crowns, now, title }: BracketProps & { now: Date; title: string }) {
  const layout = layoutBracket(bracket);
  const advance = advances(t, bracket, layout, crowns);
  const order = roundOrder(bracket);
  const current = currentIndex(
    order.map((ri) => bracket.rounds[ri].matches),
    now,
  );
  const tabs: RoundTab[] = order.map((ri, k) => {
    const r = bracket.rounds[ri];
    const parts = roundParts(t, r.label, r.title);
    return {
      side: parts.side,
      name: parts.name ?? t("pages.esports.rounds.round", { n: r.number ?? ri + 1 }),
      current: k === current && r.matches.some((m) => !isDecided(m)),
    };
  });
  return (
    <RoundTabs
      tabs={tabs}
      initial={current}
      label={t("pages.esports.view.roundPicker", { title })}
      previous={t("pages.esports.view.previous")}
      next={t("pages.esports.view.next")}
    >
      {order.map((ri) => {
        const r = bracket.rounds[ri];
        return (
          <section key={ri} aria-label={roundName(t, r, ri)}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {r.matches.map((m, mi) => (
                <li key={mi}>
                  <MatchCard
                    match={m}
                    t={t}
                    locale={locale}
                    champion={champion}
                    advance={advance[layout.nodes.findIndex((n) => n.round === ri && n.match === mi)]}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </RoundTabs>
  );
}

/** An elimination bracket: the board from a tablet up, the rounds one by one on a phone. */
export function BracketView(props: BracketProps & { now: Date; title: string }) {
  return (
    <>
      <div className="hidden md:block">
        <BracketBoard {...props} />
      </div>
      <div className="md:hidden">
        <BracketRounds {...props} />
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// Match lists: weeks, groups
// ─────────────────────────────────────────────────────────────

/**
 * Lists of matches (the weeks of a regular season, the games of each
 * group): one tab per list, opening on the current one, the matches in a
 * grid of cards. A single list needs no tabs.
 */
export function MatchLists({
  lists,
  t,
  locale,
  champion,
  now,
  label,
  wide = false,
}: {
  lists: Bracket[];
  t: T;
  locale: Locale;
  champion: string | null;
  now: Date;
  label: string;
  /** The full width of the page (no table beside): three cards a row on a desktop. */
  wide?: boolean;
}) {
  const matches = lists.map((b) => b.rounds.flatMap((r) => r.matches));
  const grid = (ms: BracketMatch[]) => (
    <ul className={cn("grid gap-3 sm:grid-cols-2", wide ? "xl:grid-cols-3" : "2xl:grid-cols-3")}>
      {ms.map((m, i) => (
        <li key={i}>
          <MatchCard match={m} t={t} locale={locale} champion={champion} />
        </li>
      ))}
    </ul>
  );
  if (lists.length === 1) return grid(matches[0]);
  const current = currentIndex(matches, now);
  return (
    <RoundTabs
      tabs={lists.map((b, i) => ({
        name: labelText(t, b.label, b.title) ?? t("pages.esports.rounds.round", { n: i + 1 }),
        current: i === current && matches[i].some((m) => !isDecided(m)),
      }))}
      initial={current}
      label={label}
      previous={t("pages.esports.view.previous")}
      next={t("pages.esports.view.next")}
    >
      {matches.map((ms, i) => (
        <div key={i}>{grid(ms)}</div>
      ))}
    </RoundTabs>
  );
}

// ─────────────────────────────────────────────────────────────
// Swiss stage
// ─────────────────────────────────────────────────────────────

function PoolHeading({ t, record, tier }: { t: T; record: [number, number] | null; tier: string | null }) {
  return (
    <h5 className="mb-2 flex items-baseline gap-2">
      {record ? (
        <>
          <span className="display-caps text-2xl text-chalk-100" aria-hidden>
            {record[0]}–{record[1]}
          </span>
          <span className="sr-only">{t("pages.esports.view.record", { w: record[0], l: record[1] })}</span>
        </>
      ) : null}
      {tier && <span className="text-xs font-semibold uppercase tracking-wide text-chalk-500">{t(`pages.esports.view.tiers.${tier}`)}</span>}
    </h5>
  );
}

/**
 * Swiss rounds: on a wide screen one column per round, its pools stacked
 * by record (2–0 above 1–1 above 0–2), like the big esports sites; on a
 * phone, one round at a time.
 */
export function SwissBoard({
  rounds,
  t,
  locale,
  champion,
  now,
}: {
  rounds: SwissRound[];
  t: T;
  locale: Locale;
  champion: string | null;
  now: Date;
}) {
  const pools = (r: SwissRound, board: boolean) =>
    r.pools.map((p, i) => (
      <section key={i} className={cn(board ? "" : "mt-4 first:mt-0")}>
        <PoolHeading t={t} record={p.record} tier={p.tier} />
        <ul className={cn("grid gap-2", !board && "sm:grid-cols-2")}>
          {p.matches.map((m, j) => (
            <li key={j}>
              <MatchCard match={m} t={t} locale={locale} champion={champion} board={board} />
            </li>
          ))}
        </ul>
      </section>
    ));
  const current = currentIndex(
    rounds.map((r) => r.pools.flatMap((p) => p.matches)),
    now,
  );
  return (
    <>
      <div role="region" aria-label={t("pages.esports.view.swissBoard")} tabIndex={0} className="hidden overflow-x-auto pb-3 md:block">
        <ol className="grid gap-4" style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(13rem, 1fr))` }}>
          {rounds.map((r) => (
            <li key={r.n} className="min-w-0">
              <h4 className="mb-3 border-b border-night-700 pb-2 font-heading text-sm font-bold uppercase text-gold-400">
                {t("pages.esports.rounds.round", { n: r.n })}
              </h4>
              <div className="space-y-5">{pools(r, true)}</div>
            </li>
          ))}
        </ol>
      </div>
      <RoundTabs
        className="md:hidden"
        tabs={rounds.map((r, i) => ({
          name: t("pages.esports.rounds.round", { n: r.n }),
          current: i === current && r.pools.some((p) => p.matches.some((m) => !isDecided(m))),
        }))}
        initial={current}
        label={t("pages.esports.view.swissBoard")}
        previous={t("pages.esports.view.previous")}
        next={t("pages.esports.view.next")}
      >
        {rounds.map((r) => (
          <div key={r.n}>{pools(r, false)}</div>
        ))}
      </RoundTabs>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// Standings
// ─────────────────────────────────────────────────────────────

/** Zones marked by the source: a colour, and a sign so the colour is never alone. */
const ZONES: Record<string, { bar: string; text: string; Icon: typeof ArrowUp }> = {
  up: { bar: "bg-azure-400", text: "text-azure-400", Icon: ArrowUp },
  seedup: { bar: "bg-azure-300", text: "text-azure-300", Icon: ArrowUp },
  stayup: { bar: "bg-azure-400", text: "text-azure-400", Icon: ArrowUp },
  stay: { bar: "bg-gold-400", text: "text-gold-400", Icon: Minus },
  staydown: { bar: "bg-gold-500", text: "text-gold-500", Icon: ArrowDown },
  down: { bar: "bg-blood-400", text: "text-blood-400", Icon: ArrowDown },
};
const knownZone = (z: string | null): z is string => z !== null && z in ZONES;

function ZoneSign({ zone, className }: { zone: string; className?: string }) {
  const { Icon, text } = ZONES[zone];
  return <Icon aria-hidden size={13} strokeWidth={3} className={cn("shrink-0", text, className)} />;
}

/**
 * A standings table: rank (with the zone's bar and sign), team, series won
 * and lost, games, differential. On a phone, the games column goes (the
 * differential stays): the table fits 360 px without scrolling.
 */
export function StandingTable({
  standing,
  caption,
  heading,
  t,
  champion,
}: {
  standing: Standing;
  caption: string;
  /** Visible title above the table, when it has its own (a group). */
  heading?: string | null;
  t: T;
  champion: string | null;
}) {
  const zones = [...new Set(standing.rows.map((r) => r.zone).filter(knownZone))];
  const cell = "whitespace-nowrap px-2 py-2 text-right sm:px-3";
  return (
    <div className="min-w-0">
      {heading && <h4 className="mb-3 font-heading text-lg font-bold uppercase text-chalk-100">{heading}</h4>}
      <div className="bevel overflow-hidden bg-night-900">
        <table className="w-full table-fixed border-collapse text-sm tabular-nums">
          <caption className="sr-only">{t("pages.esports.standings.caption", { title: caption })}</caption>
          <thead className="bg-night-800 font-heading text-xs uppercase text-chalk-400 sm:text-sm">
            <tr>
              <th scope="col" className="w-11 px-2 py-2 text-left font-bold sm:w-14 sm:px-3">
                {t("pages.esports.standings.rank")}
              </th>
              <th scope="col" className="px-2 py-2 text-left font-medium sm:px-3">
                {t("pages.esports.standings.team")}
              </th>
              <th scope="col" className="w-14 px-2 py-2 text-right font-medium sm:w-16 sm:px-3">
                {t("pages.esports.standings.series")}
              </th>
              <th scope="col" className="hidden w-20 px-3 py-2 text-right font-medium sm:table-cell">
                {t("pages.esports.standings.games")}
              </th>
              <th scope="col" className="w-11 px-2 py-2 text-right font-medium sm:w-14 sm:px-3">
                {t("pages.esports.standings.diff")}
              </th>
            </tr>
          </thead>
          <tbody>
            {standing.rows.map((r) => {
              const diff = r.games[0] - r.games[1];
              const zone = knownZone(r.zone) ? r.zone : null;
              return (
                <tr key={r.team} className="border-t border-night-800">
                  <td className="relative py-2 pl-3 pr-1 sm:pl-4">
                    {zone && <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", ZONES[zone].bar)} />}
                    <span className="flex items-center gap-1">
                      <span className="display-caps text-xl text-chalk-300">{r.rank}</span>
                      {zone && <ZoneSign zone={zone} />}
                    </span>
                    {zone && <span className="sr-only">, {t(`pages.esports.zones.${zone}`)}</span>}
                  </td>
                  <th scope="row" className="px-2 py-2 text-left font-semibold text-chalk-100 sm:px-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <TeamCrest name={r.team} size="sm" champion={r.team === champion} />
                      <TeamNameLink name={r.team} className="min-w-0 truncate" />
                    </span>
                  </th>
                  <td className={cn(cell, "font-semibold text-chalk-100")}>
                    {r.series[0]}–{r.series[1]}
                  </td>
                  <td className={cn(cell, "hidden text-chalk-300 sm:table-cell")}>
                    {r.games[0]}–{r.games[1]}
                  </td>
                  <td className={cn(cell, diff > 0 ? "text-chalk-200" : "text-chalk-500")}>{diff > 0 ? `+${diff}` : diff}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {zones.length > 0 && (
        <ul aria-label={t("pages.esports.zones.title")} className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-chalk-400">
          {zones.map((z) => (
            <li key={z} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("h-3 w-1", ZONES[z].bar)} />
              <ZoneSign zone={z} />
              {t(`pages.esports.zones.${z}`)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
