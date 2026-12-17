import { tournamentStatus, type Tournament } from "@/lib/esports";
import { liveMatches, type LiveMatch } from "./plan";

/**
 * What the home page's tournament strip says: the tournament being played,
 * and its match under way, else its next match, else its latest result.
 * Nothing outside a tournament's dates.
 */

export interface Strip {
  tournament: Tournament;
  state: "live" | "next" | "result";
  match: LiveMatch & { teams: [string, string] };
}

/** A match started this long ago without a winner still counts as being played. */
const PLAYING_MS = 4 * 3_600_000;
/** International events first, then the leagues. */
const SERIES_ORDER: Tournament["series"][] = ["m", "msc", "mpl"];

const startOf = (date: string) => Date.parse(date.length === 10 ? `${date}T00:00:00Z` : date);
const named = (m: LiveMatch): m is LiveMatch & { teams: [string, string] } => Boolean(m.teams[0] && m.teams[1]);

/** Between its first and its last day (UTC; a whole month for a date given as a month). */
function withinDates(t: Tournament, now: Date): boolean {
  const day = now.toISOString().slice(0, 10);
  if (!t.startDate || t.startDate.length !== 10 || t.startDate > day) return false;
  if (!t.endDate || t.endDate.length < 7) return false;
  return day.slice(0, t.endDate.length) <= t.endDate;
}

export function stripOf(list: Tournament[], now: Date): Strip | null {
  const time = now.getTime();
  const running = list
    .filter((t) => withinDates(t, now) && tournamentStatus(t, now) === "live")
    .sort((a, b) => SERIES_ORDER.indexOf(a.series) - SERIES_ORDER.indexOf(b.series));
  for (const tournament of running) {
    const matches = liveMatches(tournament).filter((m) => named(m) && m.date && m.date.length > 10) as Strip["match"][];
    const playing = matches
      .filter((m) => !m.winner && startOf(m.date!) <= time && time - startOf(m.date!) < PLAYING_MS)
      .sort((a, b) => startOf(a.date!) - startOf(b.date!))[0];
    if (playing) return { tournament, state: "live", match: playing };
    const next = matches.filter((m) => !m.winner && startOf(m.date!) > time).sort((a, b) => startOf(a.date!) - startOf(b.date!))[0];
    if (next) return { tournament, state: "next", match: next };
    const last = matches.filter((m) => m.winner).sort((a, b) => startOf(b.date!) - startOf(a.date!))[0];
    if (last) return { tournament, state: "result", match: last };
  }
  return null;
}
