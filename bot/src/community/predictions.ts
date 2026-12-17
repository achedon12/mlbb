import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  type APIEmbed,
  type RESTPostAPIChannelMessageJSONBody,
} from "discord.js";
import { baseEmbed, clip, COLORS, plain, withDex, type View } from "../embeds/common.js";
import { LANGUAGE } from "../i18n/index.js";
import type { BoardTask, MatchView, PredictionBoard, ResolveTask, Standing } from "../site/predictions.js";

/**
 * Esports predictions in the official server, the Discord side: the custom
 * ids of the buttons and of the score menu, and every message (the "Who
 * wins?" post, closed, settled, the leaderboards, the Oracle). Pure: the
 * manager (`managers/community.ts`) and the handler (`commands/predictions.ts`)
 * send them.
 *
 * Points only, for fun: nothing is staked, nothing but a role is won.
 */

export const PREDICT_PREFIX = "predict";
/** Points, as the site counts them (`src/lib/predictions/logic.ts`). */
export const POINTS = { winner: 1, exact: 2 } as const;

export const teamCustomId = (id: number, pick: 1 | 2) => `${PREDICT_PREFIX}:${id}:${pick}`;
export const scoreCustomId = (id: number) => `${PREDICT_PREFIX}:${id}:score`;

export interface ParsedChoice {
  id: number;
  pick: 1 | 2;
  scoreA: number | null;
  scoreB: number | null;
}

/**
 * A click on a team (`predict:<id>:1|2`) or a score picked in the menu
 * (`predict:<id>:score`, value `3-1`, team A first). Null for anything else.
 */
export function parseChoice(args: string[], values: readonly string[] = []): ParsedChoice | null {
  const [rawId, what] = args;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  if (what === "1" || what === "2") return { id, pick: Number(what) as 1 | 2, scoreA: null, scoreB: null };
  if (what !== "score") return null;
  const m = /^(\d)-(\d)$/.exec(values[0] ?? "");
  if (!m) return null;
  const scoreA = Number(m[1]);
  const scoreB = Number(m[2]);
  if (scoreA === scoreB) return null;
  return { id, pick: scoreA > scoreB ? 1 : 2, scoreA, scoreB };
}

/** Every series score of a best of `bestOf`, team A first: 2-0, 2-1, 1-2, 0-2 for a best of three. */
export function seriesScores(bestOf: number): [number, number][] {
  const wins = Math.ceil(bestOf / 2);
  const out: [number, number][] = [];
  for (let l = 0; l < wins; l++) out.push([wins, l]);
  for (let l = wins - 1; l >= 0; l--) out.push([l, wins]);
  return out;
}

const unix = (iso: string) => Math.floor(Date.parse(iso) / 1000);
/** A Discord timestamp: shown in each member's own time zone and language. */
export const stamp = (iso: string, style: "F" | "R" | "t" | "f" = "F") => `<t:${unix(iso)}:${style}>`;

const where = (m: MatchView) => [m.tournament, m.stage, m.round].filter(Boolean).map((x) => plain(x!)).join(" · ");

/** The score of a series with its winner first ("3-1"). */
const winnerScore = (a: number | null, b: number | null) => (a === null || b === null ? null : `${Math.max(a, b)}-${Math.min(a, b)}`);

function matchEmbed(view: View, m: MatchView, color: number) {
  return baseEmbed(view, color)
    .setTitle(clip(view.t("community.predictions.title", { teamA: m.teamA, teamB: m.teamB }), 256))
    .setURL(view.link(m.url));
}

/** The post before a match: one button per team, a menu for the exact score. */
export function matchPost(view: View, m: MatchView): RESTPostAPIChannelMessageJSONBody {
  const embed = matchEmbed(view, m, COLORS.violet).setDescription(
    clip(
      [
        where(m),
        view.t("community.predictions.when", { start: stamp(m.startsAt), relative: stamp(m.startsAt, "R"), bestOf: m.bestOf }),
        "",
        view.t("community.predictions.how", { winner: POINTS.winner, exact: POINTS.exact }),
      ].join("\n"),
      4096,
    ),
  );
  withDex(view, embed, "victoire");
  const teams = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(teamCustomId(m.id, 1)).setStyle(ButtonStyle.Primary).setLabel(m.teamA.slice(0, 80)),
    new ButtonBuilder().setCustomId(teamCustomId(m.id, 2)).setStyle(ButtonStyle.Danger).setLabel(m.teamB.slice(0, 80)),
  );
  const scores = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(scoreCustomId(m.id))
      .setPlaceholder(view.t("community.predictions.scorePlaceholder", { exact: POINTS.exact }).slice(0, 150))
      .addOptions(
        seriesScores(m.bestOf).map(([a, b]) => ({
          label: view.t("community.predictions.scoreOption", { team: a > b ? m.teamA : m.teamB, score: `${Math.max(a, b)}-${Math.min(a, b)}` }).slice(0, 100),
          value: `${a}-${b}`,
        })),
      ),
  );
  return { embeds: [embed.toJSON()], components: [teams.toJSON(), scores.toJSON()], allowed_mentions: { parse: [] } };
}

/** The same post once the match started: no more buttons. */
export function lockedPost(view: View, m: MatchView): RESTPostAPIChannelMessageJSONBody {
  const embed = matchEmbed(view, m, COLORS.slate).setDescription(
    clip(
      [
        where(m),
        view.t("community.predictions.when", { start: stamp(m.startsAt), relative: stamp(m.startsAt, "R"), bestOf: m.bestOf }),
        "",
        view.t("community.predictions.locked"),
      ].join("\n"),
      4096,
    ),
  );
  return { embeds: [embed.toJSON()], components: [] };
}

/** The same post once settled: the result, how the members split, how many were right. */
export function resolvedPost(view: View, task: ResolveTask): RESTPostAPIChannelMessageJSONBody {
  const lines = [where(task)];
  if (task.void || !task.result) {
    lines.push("", view.t("community.predictions.void"));
  } else {
    const winner = task.result.winner === 1 ? task.teamA : task.teamB;
    const score = winnerScore(task.result.scoreA, task.result.scoreB);
    lines.push("", view.t(score ? "community.predictions.result" : "community.predictions.resultNoScore", { team: plain(winner), score: score ?? "" }));
  }
  const s = task.shares;
  if (s.total) {
    lines.push(
      view.t("community.predictions.split", {
        teamA: plain(task.teamA),
        percentA: `${s.percentA}%`,
        teamB: plain(task.teamB),
        percentB: `${s.percentB}%`,
        total: s.total,
      }),
    );
    if (task.result && !task.void) lines.push(view.t("community.predictions.right", { correct: task.correct, exact: task.exact }));
  } else lines.push(view.t("community.predictions.noVotes"));
  const embed = matchEmbed(view, task, task.void ? COLORS.slate : COLORS.green).setDescription(clip(lines.join("\n"), 4096));
  return { embeds: [embed.toJSON()], components: [] };
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** Leaderboard lines, the first three with a medal. */
export function boardLines(view: View, entries: Standing[]): string[] {
  return entries.map(
    (e) =>
      `${MEDALS[e.rank - 1] ?? `**${e.rank}.**`} ${plain(e.discordUserName)} — ${view.t("community.predictions.boardLine", { points: e.points, correct: e.correct, exact: e.exact })}`,
  );
}

/** A match day, with its weekday ("Saturday, December 20"). */
export function matchDayLabel(day: string): string {
  return new Intl.DateTimeFormat(LANGUAGE, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}

/** After a match day: the tournament's leaderboard so far. */
export function dayBoardPost(view: View, task: BoardTask): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("community.predictions.dayTitle", { day: task.day ? matchDayLabel(task.day) : "", tournament: task.tournament }), 256))
    .setURL(view.link(task.url))
    .setDescription(clip(task.entries.length ? boardLines(view, task.entries).join("\n") : view.t("community.predictions.boardEmpty"), 4096));
  withDex(view, embed, "victoire");
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}

/** The end of the tournament: the Oracle(s) and the final leaderboard. */
export function oraclePost(view: View, task: BoardTask, roleName: string, roleId: string | null): RESTPostAPIChannelMessageJSONBody {
  const winners = task.winners ?? [];
  const role = roleId ? `<@&${roleId}>` : `**${plain(roleName)}**`;
  const intro = winners.length
    ? view.t("community.predictions.oracleText", { names: winners.map((w) => `<@${w.discordUserId}>`).join(", "), tournament: plain(task.tournament), role })
    : view.t("community.predictions.oracleNone");
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("community.predictions.oracleTitle", { tournament: task.tournament }), 256))
    .setURL(view.link(task.url))
    .setDescription(clip([intro, "", ...boardLines(view, task.entries)].join("\n"), 4096));
  withDex(view, embed, "victoire");
  // Mentions shown, nobody pinged: the role is the news, not a notification.
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}

/** `/predictions leaderboard`: the top ten and the member's own line. */
export function leaderboardReply(view: View, board: PredictionBoard): APIEmbed {
  const embed = baseEmbed(view, COLORS.brand).setTitle(
    clip(view.t("community.predictions.boardTitle", { tournament: board.tournament ?? "—" }), 256),
  );
  if (board.url) embed.setURL(view.link(board.url));
  const lines = board.entries.length ? boardLines(view, board.entries) : [view.t("community.predictions.boardEmpty")];
  if (board.entries.length) {
    lines.push(
      "",
      board.me ? view.t("community.predictions.me", { rank: board.me.rank, points: board.me.points }) : view.t("community.predictions.meNone"),
      view.t("community.predictions.predictors", { count: board.predictors }),
    );
  }
  embed.setDescription(clip(lines.join("\n"), 4096));
  withDex(view, embed, board.entries.length ? "victoire" : "surpris");
  return embed.toJSON();
}

/** The ephemeral answer to a prediction. */
export function voteReply(view: View, choice: { pick: 1 | 2; scoreA: number | null; scoreB: number | null }, teamA: string, teamB: string, startsAt: string): string {
  const team = plain(choice.pick === 1 ? teamA : teamB);
  const score = winnerScore(choice.scoreA, choice.scoreB);
  return view.t(score ? "community.predictions.votedScore" : "community.predictions.voted", { team, score: score ?? "", start: stamp(startsAt, "R") });
}

