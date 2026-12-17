import { MessageFlags, type GuildMember } from "discord.js";
import { checkGuildRoles } from "../discord/auto-roles.js";
import type { ComponentHandler } from "../discord/types.js";
import { ONBOARDING_PREFIX, onboardingReply } from "../embeds/onboarding.js";
import { log } from "../log.js";
import { applyChange, ONBOARDING_GROUPS, ONBOARDING_REASON, planGroupChange, specsOf, type OnboardingGroup } from "../managers/onboarding.js";
import { errorLabel } from "../managers/poster.js";

/**
 * Picks in the onboarding message (`onb:<server>:<group>`), in that server
 * or in a newcomer's direct messages (the server must be on the shard that
 * receives them: the first one, for a direct message). The values are role keys; the
 * roles of that group are created when missing (`OnboardingRoles`), then
 * the picks become exactly the member's roles of the group.
 *
 * The pick is acknowledged by re-sending the message's own components (the
 * same reset as the role menus), and the answer is private. Nothing past
 * the acknowledgement throws back to the dispatcher, whose error path would
 * edit the original message.
 */
export const onboardingPicker: ComponentHandler = {
  prefix: ONBOARDING_PREFIX,
  async handle(interaction, ctx, args) {
    const [guildId, group, ...rest] = args;
    const community = ctx.services.community;
    const valid =
      interaction.isStringSelectMenu() &&
      community !== undefined &&
      community !== null &&
      !rest.length &&
      /^\d{17,20}$/.test(guildId ?? "") &&
      (ONBOARDING_GROUPS as readonly string[]).includes(group ?? "") &&
      // In a server, only that server's own message.
      (interaction.guildId === null || interaction.guildId === guildId);
    if (!valid || !interaction.isStringSelectMenu() || !community) {
      await interaction.reply({ content: ctx.t("ui.onboarding.unknown"), flags: MessageFlags.Ephemeral });
      return;
    }
    const keys = interaction.values;
    const picker = group as OnboardingGroup;
    const allowed = new Set(specsOf(picker).map((s) => s.key));
    if (keys.some((k) => !allowed.has(k))) {
      await interaction.reply({ content: ctx.t("ui.onboarding.unknown"), flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.update({ components: interaction.message.components.map((row) => row.toJSON()) });
    const say = (content: string) => interaction.followUp({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
    try {
      if (!community.pickLimit.allow(`${guildId}:${interaction.user.id}`, Date.now())) {
        await say(onboardingReply(ctx, { kind: "rate_limited" }));
        return;
      }
      const guild = interaction.client.guilds.cache.get(guildId!);
      // A direct message reaches the first shard: the server must be on it.
      const member: GuildMember | null = guild
        ? interaction.inCachedGuild()
          ? interaction.member
          : await guild.members.fetch({ user: interaction.user.id, cache: false }).catch(() => null)
        : null;
      if (!guild || !member) {
        await say(onboardingReply(ctx, { kind: "unknown" }));
        return;
      }
      const ensured = await community.roles.ensure(guild.id, [picker]);
      if (!ensured.ok) {
        await say(onboardingReply(ctx, ensured.reason === "forbidden" ? { kind: "refused" } : { kind: "failed" }));
        return;
      }
      const groupIds = specsOf(picker).flatMap((s) => ensured.ids[s.key] ?? []);
      const picked = keys.flatMap((k) => ensured.ids[k] ?? []);
      const change = planGroupChange(picker, groupIds, new Set(member.roles.cache.keys()), picked);
      if (!change) {
        await say(onboardingReply(ctx, { kind: "unknown" }));
        return;
      }
      const outcome = await applyChange(
        change,
        (roleIds) => checkGuildRoles(guild, roleIds),
        (role) => guild.members.addRole({ user: member.id, role, reason: ONBOARDING_REASON }),
        (role) => guild.members.removeRole({ user: member.id, role, reason: ONBOARDING_REASON }),
      );
      await say(onboardingReply(ctx, outcome));
    } catch (error) {
      log.warn("onboarding pick failed", { error: errorLabel(error) });
    }
  },
};
