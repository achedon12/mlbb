import type { Bracket, BracketMatch, Round, Stage, StandingRow } from "./esports";

/**
 * How a tournament's stages are drawn: which brackets are elimination trees
 * and which are plain match lists (groups, weeks, Swiss rounds), where each
 * match of a tree sits and where its winner goes, the record of each Swiss
 * pool, the standings of a stage the source gives without a table, and the
 * round a visitor should land on.
 *
 * Pure functions over the synced data: nothing here invents a result. When
 * the data does not say something (who plays a match not drawn yet), the
 * structure of the bracket does, and only when it is unambiguous.
 */

// ─────────────────────────────────────────────────────────────
// Matches
// ─────────────────────────────────────────────────────────────

/** Decided: the source names a winner. */
export const isDecided = (m: BracketMatch) => m.winner !== null;

/** Under way or over: a winner, or at least one game counted. */
export const isPlayed = (m: BracketMatch) => m.winner !== null || (m.score !== null && m.score[0] + m.score[1] > 0);

/** The team that won a match, when the source names it. */
export const winnerOf = (m: BracketMatch): string | null => (m.winner ? (m.teams[m.winner - 1] ?? null) : null);

/**
 * A plain list of matches (a group's games, a week, a Swiss round): one round
 * without a name. A bracket with named rounds is an elimination tree.
 */
export const isMatchList = (b: Bracket) => b.rounds.length === 1 && !b.rounds[0].label && !b.rounds[0].title;

export const isSwissStage = (stage: Stage) =>
  stage.key === "swissStage" || stage.standings.some((s) => s.kind === "swiss");

// ─────────────────────────────────────────────────────────────
// Elimination brackets
// ─────────────────────────────────────────────────────────────

/** Upper bracket (or a single elimination tree), lower bracket, grand final and third place. */
export type Section = "upper" | "lower" | "final";

export function sectionOf(round: Pick<Round, "label">): Section {
  const kind = round.label?.kind;
  if (kind === "grandFinal" || kind === "thirdPlace") return "final";
  return round.label?.side === "lower" ? "lower" : "upper";
}

export interface BracketNode {
  /** Index of the round in `bracket.rounds`. */
  round: number;
  /** Index of the match in its round. */
  match: number;
  /** Column, from 0 (left) to `columns - 1`. */
  col: number;
  section: Section;
  /** Vertical position, in match rows from the top of the bracket. */
  y: number;
  /** Index (in `nodes`) of the match the winner plays next, if known. */
  next: number | null;
  /** Whether `next` was read from the results (the winner plays there) or from the bracket's shape. */
  nextFrom: "result" | "shape" | null;
}

export interface BracketLayout {
  columns: number;
  nodes: BracketNode[];
  /** Total height, in match rows. */
  rows: number;
  /** Top of the lower bracket, in match rows; `null` without one. */
  lowerTop: number | null;
}

/** Space between the upper and the lower bracket, in match rows (room for the lower headers). */
export const LOWER_GAP = 0.75;

/**
 * Columns, links and vertical positions of an elimination bracket.
 *
 * Columns follow the source's round numbers (Liquipedia's `R1`, `R2`…): a
 * double elimination bracket puts its upper final in the same column as the
 * lower final, the grand final last. The winner of a match goes to the next
 * match where the results show them playing; for a match not played yet,
 * the shape decides: twice as many matches in a column as in the next one
 * pair them two by two, as many feed them one to one. A match sits halfway
 * between the two matches that feed it, like on a printed bracket.
 */
export function layoutBracket(bracket: Pick<Bracket, "rounds">): BracketLayout {
  const numbers = bracket.rounds.map((r, i) => r.number ?? i + 1);
  const distinct = [...new Set(numbers)].sort((a, b) => a - b);
  const colOf = new Map(distinct.map((n, i) => [n, i]));

  const nodes: BracketNode[] = [];
  bracket.rounds.forEach((r, ri) => {
    const col = colOf.get(numbers[ri])!;
    const section = sectionOf(r);
    r.matches.forEach((_, mi) => nodes.push({ round: ri, match: mi, col, section, y: 0, next: null, nextFrom: null }));
  });
  const matchOf = (n: BracketNode) => bracket.rounds[n.round].matches[n.match];
  const isGrandFinal = (n: BracketNode) => bracket.rounds[n.round].label?.kind === "grandFinal";
  // Where a winner can go: later in their own half, or to the grand final.
  const reachable = (from: BracketNode, to: BracketNode) =>
    to.col > from.col && from.section !== "final" && (to.section === from.section || isGrandFinal(to));
  const inColumn = (col: number, section: Section | "next", from?: BracketNode) =>
    nodes.filter((n) => n.col === col && (section === "next" ? reachable(from!, n) : n.section === section));

  for (const node of nodes) {
    if (node.section === "final") continue;
    const won = winnerOf(matchOf(node));
    if (won) {
      const later = nodes
        .filter((n) => reachable(node, n) && matchOf(n).teams.includes(won))
        .sort((a, b) => a.col - b.col);
      if (later[0]) {
        node.next = nodes.indexOf(later[0]);
        node.nextFrom = "result";
        continue;
      }
    }
    const targetCols = nodes.filter((n) => reachable(node, n)).map((n) => n.col);
    if (targetCols.length === 0) continue;
    const nextCol = Math.min(...targetCols);
    const here = inColumn(node.col, node.section);
    const there = inColumn(nextCol, "next", node);
    const i = here.indexOf(node);
    const target = there.length * 2 === here.length ? there[Math.floor(i / 2)] : there.length === here.length ? there[i] : null;
    if (target) {
      node.next = nodes.indexOf(target);
      node.nextFrom = "shape";
    }
  }

  const feeders = (target: BracketNode) => nodes.filter((n) => n.next !== null && nodes[n.next] === target);
  const place = (section: Section, top: number) => {
    for (let col = 0; col < distinct.length; col++) {
      let previous: number | null = null;
      for (const node of inColumn(col, section)) {
        const from = feeders(node).filter((f) => f.section === section || section === "final");
        const wanted = from.length ? from.reduce((sum, f) => sum + f.y, 0) / from.length : (previous ?? top - 1) + 1;
        node.y = previous === null ? Math.max(wanted, top) : Math.max(wanted, previous + 1);
        previous = node.y;
      }
    }
  };
  const bottom = (section: Section) => {
    const ys = nodes.filter((n) => n.section === section).map((n) => n.y + 1);
    return ys.length ? Math.max(...ys) : 0;
  };

  place("upper", 0);
  const hasLower = nodes.some((n) => n.section === "lower");
  const lowerTop = hasLower ? bottom("upper") + LOWER_GAP : null;
  if (lowerTop !== null) place("lower", lowerTop);
  // The grand final halfway between its feeders, a third place match under it.
  for (let col = 0; col < distinct.length; col++) {
    let previous: number | null = null;
    for (const node of inColumn(col, "final")) {
      const from = feeders(node);
      const wanted = from.length ? from.reduce((sum, f) => sum + f.y, 0) / from.length : (previous ?? -1) + 1;
      node.y = previous === null ? wanted : Math.max(wanted, previous + 1.25);
      previous = node.y;
    }
  }
  return {
    columns: distinct.length,
    nodes,
    rows: Math.max(bottom("upper"), bottom("lower"), bottom("final")),
    lowerTop,
  };
}

/**
 * Order in which a visitor reads the rounds one at a time (on a phone): by
 * the date of their first match, so a lower bracket round played between
 * two upper rounds comes between them; by column when dates are missing.
 */
export function roundOrder(bracket: Pick<Bracket, "rounds">): number[] {
  const layout = layoutBracket(bracket);
  const colOf = (ri: number) => layout.nodes.find((n) => n.round === ri)?.col ?? ri;
  const SECTION_ORDER: Record<Section, number> = { upper: 0, lower: 1, final: 2 };
  const first = (r: Round) =>
    r.matches
      .map((m) => m.date)
      .filter((d): d is string => Boolean(d))
      .sort()[0] ?? null;
  return bracket.rounds
    .map((r, i) => ({ i, date: first(r), col: colOf(i), section: SECTION_ORDER[sectionOf(r)] }))
    .sort((a, b) => {
      if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
      return a.col - b.col || a.section - b.section || a.i - b.i;
    })
    .map((x) => x.i);
}

// ─────────────────────────────────────────────────────────────
// Which round to show first
// ─────────────────────────────────────────────────────────────

/** A match whose start is this far behind still counts as current (results come with the daily sync). */
const STILL_CURRENT_MS = 12 * 3_600_000;

/**
 * The round to open on: the first one with a match still to decide (not
 * one left undecided long ago, which the source sometimes does), the last
 * round with a result once everything is over, the first one otherwise.
 */
export function currentIndex(rounds: BracketMatch[][], now = new Date()): number {
  const limit = now.getTime() - STILL_CURRENT_MS;
  const pending = rounds.findIndex((ms) =>
    ms.some((m) => !isDecided(m) && (m.date === null || new Date(m.date).getTime() >= limit)),
  );
  if (pending >= 0) return pending;
  for (let i = rounds.length - 1; i >= 0; i--) if (rounds[i].some(isDecided)) return i;
  return 0;
}

// ─────────────────────────────────────────────────────────────
// Swiss stage
// ─────────────────────────────────────────────────────────────

export type SwissTier = "high" | "mid" | "low";

export interface SwissPool {
  /** Wins and losses of the teams of this pool before the round. */
  record: [number, number] | null;
  tier: SwissTier | null;
  matches: BracketMatch[];
}

export interface SwissRound {
  n: number;
  pools: SwissPool[];
}

const TIER_ORDER: Record<SwissTier, number> = { high: 0, mid: 1, low: 2 };

/** Round number and tier of a Swiss match list ("Round 3 High Matches"). */
export function swissListOf(b: Pick<Bracket, "title" | "label">): { n: number; tier: SwissTier | null } | null {
  const n = b.label?.kind === "round" && b.label.n ? b.label.n : Number(/\bround\s*(\d+)/i.exec(b.title ?? "")?.[1] ?? NaN);
  if (!Number.isFinite(n)) return null;
  const tier = /\b(high|mid|low)\b/i.exec(b.title ?? "")?.[1]?.toLowerCase() as SwissTier | undefined;
  return { n, tier: tier ?? null };
}

/**
 * Wins needed to qualify (and losses to be out) in a Swiss stage of `rounds`
 * rounds: 3 over 5 rounds, 2 over 3. `null` when the count does not tell.
 */
export const swissTarget = (rounds: number) => (rounds >= 3 && rounds % 2 === 1 ? (rounds + 1) / 2 : null);

/** Records possible before round `n` (1-based), best first. */
export function swissRecords(n: number, target: number): [number, number][] {
  const records: [number, number][] = [];
  for (let w = n - 1; w >= 0; w--) {
    const l = n - 1 - w;
    if (w < target && l < target) records.push([w, l]);
  }
  return records;
}

/**
 * Swiss rounds, each split into pools of teams with the same record. The
 * record of a pool comes from the results when every team in it is known;
 * otherwise from the format: before round 3 of a 3-win Swiss, the pools are
 * 2–0, 1–1 and 0–2, in the source's High, Mid, Low order.
 */
export function swissRounds(lists: Pick<Bracket, "title" | "label" | "rounds">[]): { rounds: SwissRound[]; target: number | null } {
  const byRound = new Map<number, { tier: SwissTier | null; matches: BracketMatch[] }[]>();
  for (const b of lists) {
    const id = swissListOf(b);
    if (!id) continue;
    const pools = byRound.get(id.n) ?? [];
    pools.push({ tier: id.tier, matches: b.rounds.flatMap((r) => r.matches) });
    byRound.set(id.n, pools);
  }
  const numbers = [...byRound.keys()].sort((a, b) => a - b);
  const target = swissTarget(numbers.length ? Math.max(...numbers) : 0);
  const record = new Map<string, [number, number]>();
  const rounds: SwissRound[] = numbers.map((n) => {
    const raw = byRound.get(n)!;
    const pools = raw.every((p) => p.tier) ? [...raw].sort((a, b) => TIER_ORDER[a.tier!] - TIER_ORDER[b.tier!]) : raw;
    const expected = target ? swissRecords(n, target) : [];
    const out: SwissPool[] = pools.map((p, i) => {
      const teams = p.matches.flatMap((m) => m.teams);
      const known = teams.length > 0 && teams.every((t) => t && record.has(t)) ? teams.map((t) => record.get(t!)!) : null;
      const same = known && known.every((r) => r[0] === known[0][0] && r[1] === known[0][1]) ? known[0] : null;
      const fromResults = n === 1 && teams.every(Boolean) ? ([0, 0] as [number, number]) : same;
      return {
        record: fromResults ?? (expected.length === pools.length ? expected[i] : null),
        tier: p.tier,
        matches: p.matches,
      };
    });
    // Records after this round, for the next one.
    for (const p of out) {
      for (const m of p.matches) {
        const w = winnerOf(m);
        if (!w) continue;
        for (const team of m.teams) {
          if (!team) continue;
          const [wins, losses] = record.get(team) ?? [0, 0];
          record.set(team, team === w ? [wins + 1, losses] : [wins, losses + 1]);
        }
      }
    }
    return { n, pools: out };
  });
  return { rounds, target };
}

// ─────────────────────────────────────────────────────────────
// Standings recomputed from match lists
// ─────────────────────────────────────────────────────────────

/**
 * Standings of the teams of a set of matches, for a stage whose page has no
 * table (a regular season listed week by week, a group listed match by
 * match): series won, then lost, then game differential, then games won —
 * the order the sync uses for the tables it recomputes. Teams tied on series
 * and differential share the rank; no head-to-head. With `target` (Swiss),
 * the teams that reached it are marked qualified or out.
 */
export function standingsFromMatches(matches: BracketMatch[], target: number | null = null): StandingRow[] {
  const rows = new Map<string, { team: string; series: [number, number]; games: [number, number] }>();
  const row = (team: string) => {
    if (!rows.has(team)) rows.set(team, { team, series: [0, 0], games: [0, 0] });
    return rows.get(team)!;
  };
  for (const m of matches) {
    const [a, b] = m.teams;
    if (a) row(a);
    if (b) row(b);
    if (!a || !b || !m.winner) continue;
    const ra = row(a);
    const rb = row(b);
    (m.winner === 1 ? ra : rb).series[0] += 1;
    (m.winner === 1 ? rb : ra).series[1] += 1;
    if (m.score) {
      ra.games[0] += m.score[0];
      ra.games[1] += m.score[1];
      rb.games[0] += m.score[1];
      rb.games[1] += m.score[0];
    }
  }
  const diff = (r: { games: [number, number] }) => r.games[0] - r.games[1];
  const tieKey = (r: { series: [number, number]; games: [number, number] }) => `${r.series[0]}|${r.series[1]}|${diff(r)}`;
  const sorted = [...rows.values()].sort(
    (x, y) =>
      y.series[0] - x.series[0] ||
      x.series[1] - y.series[1] ||
      diff(y) - diff(x) ||
      y.games[0] - x.games[0] ||
      x.team.localeCompare(y.team),
  );
  return sorted.map((r) => ({
    rank: sorted.findIndex((o) => tieKey(o) === tieKey(r)) + 1,
    team: r.team,
    series: r.series,
    games: r.games,
    zone: target === null ? null : r.series[0] >= target ? "up" : r.series[1] >= target ? "down" : null,
  }));
}

// ─────────────────────────────────────────────────────────────
// Dates
// ─────────────────────────────────────────────────────────────

/** First and last match dates of a stage (full ISO), for its schedule and its structured data. */
export function stageDates(stage: Pick<Stage, "brackets">): { start: string; end: string } | null {
  const dates = stage.brackets
    .flatMap((b) => b.rounds.flatMap((r) => r.matches.map((m) => m.date)))
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null;
}

/** The match listed at the tournament's next match time, with its stage. */
export function findMatchAt(stages: Stage[], date: string | null): { match: BracketMatch; stage: Stage } | null {
  if (!date) return null;
  for (const stage of stages) {
    for (const b of stage.brackets) {
      for (const r of b.rounds) {
        for (const m of r.matches) if (m.date === date) return { match: m, stage };
      }
    }
  }
  return null;
}
