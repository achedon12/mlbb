import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  type APIActionRowComponent,
  type APIComponentInMessageActionRow,
  type APIEmbed,
  type ButtonBuilder,
} from "discord.js";
import { componentEmoji } from "../discord/role-menus.js";
import { GROUP_MODE, ONBOARDING_GROUPS, specsOf, type ApplyOutcome, type OnboardingGroup, type OnboardingRoleSpec } from "../managers/onboarding.js";
import { baseEmbed, clip, COLORS, label, linkButton, withDex, type View } from "./common.js";
import { escapeName } from "./greetings.js";

/**
 * The onboarding message: a short welcome (or, for `/community panel`, an
 * invitation to everyone), three pickers (languages, lanes, rank) and a link
 * to the site's account page, where a member links their MLBB card for the
 * verified rank and lane roles. The pickers' values are role keys, not ids:
 * the message is posted before any role exists, the bot creates them on the
 * first pick. `onb:<server>:<group>` carries the server, for a copy sent by
 * direct message.
 */

export const ONBOARDING_PREFIX = "onb";
export const onboardingSelectId = (guildId: string, group: OnboardingGroup) => `${ONBOARDING_PREFIX}:${guildId}:${group}`;

/** The account page's Discord card, where the linked roles start. */
export const ACCOUNT_LINK_PATH = "/account#discord-card";

export interface OnboardingBody {
  content?: string;
  embeds: APIEmbed[];
  components: APIActionRowComponent<APIComponentInMessageActionRow>[];
  allowed_mentions: { parse: []; users?: string[] };
}

export function optionLabel(view: View, spec: OnboardingRoleSpec): string {
  const value = spec.key.slice(spec.key.indexOf("_") + 1);
  if (spec.group === "lang") return spec.name;
  return label(view, spec.group === "lane" ? "choices.lfgLane" : "choices.lfgRank", value);
}

export function onboardingSelect(view: View, guildId: string, group: OnboardingGroup): StringSelectMenuBuilder {
  const specs = specsOf(group);
  return new StringSelectMenuBuilder()
    .setCustomId(onboardingSelectId(guildId, group))
    .setPlaceholder(clip(view.t(`ui.onboarding.pick.${group}`), 150))
    .setMinValues(0)
    .setMaxValues(GROUP_MODE[group] === "single" ? 1 : specs.length)
    .addOptions(
      specs.map((spec) => {
        const emoji = componentEmoji(spec.emoji);
        return { label: clip(optionLabel(view, spec), 100), value: spec.key, ...(emoji ? { emoji } : {}) };
      }),
    );
}

/** `member` set: the welcome of a newcomer (pinging them alone); unset: the panel for everyone. */
export function onboardingMessage(view: View, guildId: string, member?: { id: string; name: string; guildName: string }): OnboardingBody {
  const embed = withDex(
    view,
    baseEmbed(view, COLORS.brand)
      .setTitle(clip(member ? view.t("ui.onboarding.welcomeTitle", { name: escapeName(member.name) }) : view.t("ui.onboarding.panelTitle"), 256))
      .setDescription(
        clip(
          [
            member ? view.t("ui.onboarding.welcomeBody", { server: escapeName(member.guildName) }) : view.t("ui.onboarding.panelBody"),
            view.t("ui.onboarding.howTo"),
            view.t("ui.onboarding.linkedRoles"),
          ].join("\n\n"),
          4096,
        ),
      ),
    "salut",
  );
  const rows = ONBOARDING_GROUPS.map((group) => new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(onboardingSelect(view, guildId, group)).toJSON());
  const link = new ActionRowBuilder<ButtonBuilder>().addComponents(linkButton(view.t("ui.onboarding.linkButton"), view.link(ACCOUNT_LINK_PATH))).toJSON();
  return {
    ...(member ? { content: `<@${member.id}>` } : {}),
    embeds: [embed.toJSON()],
    components: [...rows, link],
    allowed_mentions: member ? { parse: [], users: [member.id] } : { parse: [] },
  };
}

const mentions = (ids: readonly string[]) => ids.map((id) => `<@&${id}>`).join(", ");

/** What a member is told, privately, after a pick. */
export function onboardingReply(view: View, outcome: ApplyOutcome | { kind: "rate_limited" } | { kind: "unknown" }): string {
  switch (outcome.kind) {
    case "changed": {
      const lines: string[] = [];
      if (outcome.added.length) lines.push(view.t("ui.roleMenu.added", { roles: mentions(outcome.added) }));
      if (outcome.removed.length) lines.push(view.t("ui.roleMenu.removed", { roles: mentions(outcome.removed) }));
      return lines.join("\n") || view.t("ui.roleMenu.failed");
    }
    case "unchanged":
      return view.t("ui.onboarding.unchanged");
    case "refused":
      return view.t("ui.onboarding.refused");
    case "rate_limited":
      return view.t("ui.roleMenu.rateLimited");
    case "unknown":
      return view.t("ui.onboarding.unknown");
    case "failed":
      return view.t("ui.roleMenu.failed");
  }
}
