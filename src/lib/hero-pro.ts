import { gameLineups, type ProMatch } from "./esports-players";

/**
 * A hero in pro play, from Liquipedia's match pages: who picked it and how those games ended. Liquipedia
 * records no items, emblems or spells for Mobile Legends, so there is no pro build to show.
 */

export interface HeroProGame {
  tournament: string;
  stage: string | null;
  date: string | null;
  team: string;
  opponent: string;
  won: boolean;
  /** Only when the draft is complete: picks follow the lineup's lane order. */
  player: string | null;
}

export interface HeroProLine {
  slug: string;
  games: number;
  wins: number;
}

export interface HeroProUsage {
  teams: HeroProLine[];
  players: (HeroProLine & { team: string })[];
  /** Newest first; undated matches last. */
  games: HeroProGame[];
}

const byGames = <L extends HeroProLine>(lines: Iterable<L>): L[] =>
  [...lines].sort((a, b) => b.games - a.games || b.wins - a.wins || a.slug.localeCompare(b.slug));

export function heroProUsage(hero: string, matches: ProMatch[], tournaments: ReadonlySet<string>): HeroProUsage {
  const teams = new Map<string, HeroProLine>();
  const players = new Map<string, HeroProLine & { team: string }>();
  const games: HeroProGame[] = [];

  for (const m of matches) {
    if (!tournaments.has(m.tournament)) continue;
    for (const g of m.games) {
      const lineups = gameLineups(m, g);
      for (const side of [0, 1] as const) {
        const slot = g.picks[side].indexOf(hero);
        if (slot < 0) continue;
        const team = m.teams[side];
        const won = g.winner === side + 1;
        const player = g.picks[side].length === 5 ? (lineups[side]?.[slot] ?? null) : null;

        const line = teams.get(team) ?? { slug: team, games: 0, wins: 0 };
        line.games += 1;
        if (won) line.wins += 1;
        teams.set(team, line);

        if (player) {
          const p = players.get(player) ?? { slug: player, team, games: 0, wins: 0 };
          p.games += 1;
          if (won) p.wins += 1;
          p.team = team;
          players.set(player, p);
        }
        games.push({ tournament: m.tournament, stage: m.stage, date: m.date, team, opponent: m.teams[1 - side], won, player });
      }
    }
  }

  // Same date (or none): the later entry, so the later game, comes first.
  const dated = games
    .map((g, i) => ({ g, i }))
    .sort((a, b) => {
      if (a.g.date === b.g.date) return b.i - a.i;
      if (a.g.date === null) return 1;
      if (b.g.date === null) return -1;
      return a.g.date < b.g.date ? 1 : -1;
    })
    .map((x) => x.g);

  return { teams: byGames(teams.values()), players: byGames(players.values()), games: dated };
}
