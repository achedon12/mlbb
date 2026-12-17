import { ButtonStyle, ComponentType, type APIActionRowComponent, type APIComponentInMessageActionRow, type RESTPostAPIChannelMessageJSONBody } from "discord.js";
import { baseEmbed, clip, COLORS, plain, type View } from "../embeds/common.js";
import { LANES, type Lane } from "../site/game-data.js";
import { COMMUNITY_TIERS, type TierResults } from "../site/community-events.js";
import { monthLabel } from "./i18n.js";

/**
 * The official server's monthly community tier list vote, pure: the custom
 * ids, the lane menus (Discord shows 25 options per menu, the biggest lane
 * has about forty heroes: two menus at most), the merge of a menu's picks
 * into a member's lane, and the messages. Each member names up to
 * `MAX_PICKS` "strongest" heroes per lane; the site turns the month's
 * votes into tiers (`src/lib/community-events/tier-vote.ts`).
 */

export const TIER_VOTE_PREFIX = "ctv";
export const MAX_PICKS = 5;
/** Discord's cap on a select menu's options. */
export const MENU_SIZE = 25;
export const SITE_PATH = "/tier-list/community";

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface VoteHero {
  slug: string;
  name: string;
  lanes: string[];
}

export const isLane = (value: string): value is Lane => (LANES as readonly string[]).includes(value);

/**
 * A lane's heroes in alphabetical order, cut into menus of even size (21
 * and 21 rather than 25 and 17), each at most `MENU_SIZE`.
 */
export function lanePages(heroes: readonly VoteHero[], lane: Lane): VoteHero[][] {
  const list = heroes.filter((h) => h.lanes.includes(lane)).sort((a, b) => a.name.localeCompare(b.name, "en"));
  if (!list.length) return [];
  const count = Math.ceil(list.length / MENU_SIZE);
  const size = Math.ceil(list.length / count);
  return Array.from({ length: count }, (_, i) => list.slice(i * size, (i + 1) * size));
}

/**
 * A member's lane after picking in one menu: the picks of the other menus
 * kept, this menu's replaced by what is selected now. Null past the cap.
 */
export function mergePicks(current: readonly string[], page: readonly string[], selected: readonly string[], max = MAX_PICKS): string[] | null {
  const inPage = new Set(page);
  const kept = current.filter((slug) => !inPage.has(slug));
  const added = [...new Set(selected)].filter((slug) => inPage.has(slug));
  const next = [...kept, ...added];
  return next.length > max ? null : next;
}

export type TierVoteAction = { kind: "lane"; month: string; lane: Lane } | { kind: "page"; month: string; lane: Lane; page: number } | { kind: "clear"; month: string; lane: Lane };

export const laneButtonId = (month: string, lane: Lane) => `${TIER_VOTE_PREFIX}:l:${month}:${lane}`;
export const pageMenuId = (month: string, lane: Lane, page: number) => `${TIER_VOTE_PREFIX}:p:${month}:${lane}:${page}`;
export const clearButtonId = (month: string, lane: Lane) => `${TIER_VOTE_PREFIX}:c:${month}:${lane}`;

/** The custom id's parts after the prefix, read back; null for anything unexpected. */
export function parseTierVoteId(args: readonly string[]): TierVoteAction | null {
  const [kind, month, lane, page] = args;
  if (!month || !MONTH.test(month) || !lane || !isLane(lane)) return null;
  if (kind === "l" && args.length === 3) return { kind: "lane", month, lane };
  if (kind === "c" && args.length === 3) return { kind: "clear", month, lane };
  if (kind === "p" && args.length === 4 && /^\d$/.test(page ?? "")) return { kind: "page", month, lane, page: Number(page) };
  return null;
}

const laneName = (view: View, lane: string) => view.t(`events.lanes.${lane}`);

/** The month's vote post: what it is, a button per lane. */
export function votePost(view: View, month: string): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("events.tierVote.title", { month: monthLabel(view.locale, month) }), 256))
    .setURL(view.link(SITE_PATH))
    .setDescription(clip([view.t("events.tierVote.intro", { max: MAX_PICKS }), "", view.t("events.tierVote.howTo")].join("\n"), 4096));
  const lanes: APIActionRowComponent<APIComponentInMessageActionRow> = {
    type: ComponentType.ActionRow,
    components: LANES.map((lane) => ({ type: ComponentType.Button, style: ButtonStyle.Primary, custom_id: laneButtonId(month, lane), label: laneName(view, lane) })),
  };
  const site: APIActionRowComponent<APIComponentInMessageActionRow> = {
    type: ComponentType.ActionRow,
    components: [{ type: ComponentType.Button, style: ButtonStyle.Link, url: view.link(SITE_PATH), label: view.t("events.tierVote.site") }],
  };
  return { embeds: [embed.toJSON()], components: [lanes, site], allowed_mentions: { parse: [] } };
}

/** The vote post once the month is over: the same text, no buttons. */
export function endedPost(view: View, month: string): RESTPostAPIChannelMessageJSONBody {
  const post = votePost(view, month);
  const embed = post.embeds![0]!;
  return { embeds: [{ ...embed, description: clip(`${embed.description ?? ""}\n\n${view.t("events.tierVote.ended")}`, 4096) }], components: [], allowed_mentions: { parse: [] } };
}

/** The member's own picker for a lane (ephemeral): their picks, one menu per page, a clear button. */
export function pickerReply(view: View, month: string, lane: Lane, pages: readonly VoteHero[][], picks: readonly string[]) {
  const names = new Map(pages.flat().map((h) => [h.slug, h.name]));
  const chosen = picks.map((slug) => names.get(slug) ?? slug);
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("events.tierVote.pickerTitle", { lane: laneName(view, lane) }), 256))
    .setDescription(
      chosen.length
        ? view.t("events.tierVote.pickerPicks", { count: chosen.length, max: MAX_PICKS, heroes: chosen.map((n) => `**${plain(n)}**`).join(", ") })
        : view.t("events.tierVote.pickerNone", { max: MAX_PICKS }),
    );
  const picked = new Set(picks);
  const menus: APIActionRowComponent<APIComponentInMessageActionRow>[] = pages.map((page, i) => ({
    type: ComponentType.ActionRow,
    components: [
      {
        type: ComponentType.StringSelect,
        custom_id: pageMenuId(month, lane, i),
        placeholder: clip(view.t("events.tierVote.placeholder", { from: page[0]!.name, to: page[page.length - 1]!.name }), 150),
        min_values: 0,
        max_values: Math.min(MAX_PICKS, page.length),
        options: page.map((h) => ({ label: clip(h.name, 100), value: h.slug, default: picked.has(h.slug) })),
      },
    ],
  }));
  const clear: APIActionRowComponent<APIComponentInMessageActionRow> = {
    type: ComponentType.ActionRow,
    components: [{ type: ComponentType.Button, style: ButtonStyle.Secondary, custom_id: clearButtonId(month, lane), label: view.t("events.tierVote.clear"), disabled: picks.length === 0 }],
  };
  return { embeds: [embed.toJSON()], components: [...menus, clear] };
}

/** The month's results: per lane, the heroes named, by tier. */
export function resultsPost(view: View, results: TierResults): RESTPostAPIChannelMessageJSONBody {
  const embed = baseEmbed(view, COLORS.brand)
    .setTitle(clip(view.t("events.tierVote.resultsTitle", { month: monthLabel(view.locale, results.month) }), 256))
    // The month at the end of the link marks the post, found again after a restart.
    .setURL(`${view.link(SITE_PATH)}#${results.month}`);
  if (!results.voters) {
    embed.setDescription(view.t("events.tierVote.resultsEmpty"));
    return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
  }
  embed.setDescription(view.t("events.tierVote.resultsIntro", { voters: results.voters }));
  for (const lane of results.lanes) {
    const lines = COMMUNITY_TIERS.flatMap((tier) => {
      const heroes = lane.heroes.filter((h) => h.tier === tier);
      return heroes.length ? [`**${tier}** · ${heroes.map((h) => `${plain(h.name)} (${view.percent(h.share * 100)})`).join(", ")}`] : [];
    });
    embed.addFields({
      name: clip(`${laneName(view, lane.lane)} · ${view.t("events.tierVote.laneVoters", { count: lane.voters })}`, 256),
      value: clip(lines.join("\n") || view.t("events.tierVote.laneEmpty"), 1024),
    });
  }
  return { embeds: [embed.toJSON()], allowed_mentions: { parse: [] } };
}
