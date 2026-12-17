import {
  MessageFlags,
  PermissionFlagsBits,
  Routes,
  type ButtonInteraction,
  type Guild,
  type GuildMember,
  type SlashCommandIntegerOption,
  type StringSelectMenuInteraction,
} from "discord.js";
import { choiceOption, optionName, slash, stringOption } from "../discord/builders.js";
import { canPostIn, type Community } from "../discord/community.js";
import type { Command, ComponentHandler, Context } from "../discord/types.js";
import { label } from "../embeds/common.js";
import { LFG_ACTIONS, LFG_PREFIX, lfgMessage, type LfgAction } from "../embeds/lfg.js";
import { localizations, t } from "../i18n/index.js";
import { log } from "../log.js";
import {
  clampSlots,
  createLfg,
  LFG_LANES,
  LFG_MAX_SLOTS,
  LFG_MIN_SLOTS,
  LFG_MODES,
  LFG_NOTE_MAX,
  LFG_RANKS,
  type LfgCloseReason,
  type LfgOutcome,
  type LfgPost,
  type Render,
} from "../managers/lfg.js";
import { memberBadge, type BadgeRole } from "../managers/onboarding.js";
import { errorLabel } from "../managers/poster.js";

/**
 * `/lfg`, the official server's "looking for group" post, and its buttons
 * (`lfg:join`, `lfg:leave`, `lfg:voice`, `lfg:close`). The rules and the
 * persistence are `LfgManager`'s (`managers/lfg.ts`); this reads Discord's
 * side: options, the member's roles, permissions, and answers.
 */

const slotsOption = (o: SlashCommandIntegerOption) =>
  o
    .setName(optionName("lfg", "slots"))
    .setNameLocalizations(localizations("commands.lfg.options.slots.name"))
    .setDescription(t("en", "commands.lfg.options.slots.description"))
    .setDescriptionLocalizations(localizations("commands.lfg.options.slots.description"))
    .setRequired(true)
    .setMinValue(LFG_MIN_SLOTS)
    .setMaxValue(LFG_MAX_SLOTS);

/** The member's roles as the badge reads them (names and positions from the server's cache). */
export function badgeRoles(member: GuildMember): BadgeRole[] {
  return member.roles.cache.filter((r) => r.id !== member.guild.id).map((r) => ({ id: r.id, name: r.name, position: r.position }));
}

async function badgeOf(community: Community, member: GuildMember): Promise<string | null> {
  const settings = await community.api.settings(member.guild.id).catch(() => null);
  return memberBadge(badgeRoles(member), new Set(Object.values(settings?.onboardingRoles ?? {})));
}

const messageLink = (guildId: string, channelId: string, messageId: string) => `https://discord.com/channels/${guildId}/${channelId}/${messageId}`;

export const lfg: Command = {
  key: "lfg",
  ephemeral: true,
  guildOnly: true,
  supportOnly: true,
  data: () =>
    slash("lfg", { guildOnly: true })
      .addStringOption(choiceOption("lfg", "mode", "lfgMode", LFG_MODES, true))
      .addIntegerOption(slotsOption)
      .addStringOption(choiceOption("lfg", "lane", "lfgLane", LFG_LANES))
      .addStringOption(choiceOption("lfg", "rank", "lfgRank", LFG_RANKS))
      .addStringOption(stringOption("lfg", "note", { maxLength: LFG_NOTE_MAX }))
      .toJSON(),
  async execute(interaction, ctx) {
    const community = ctx.services.community;
    if (!community || !interaction.inCachedGuild()) {
      await interaction.editReply({ content: ctx.t("ui.community.unavailable") });
      return;
    }
    const guild = interaction.guild;
    const existing = community.lfg.openBy(guild.id, interaction.user.id);
    if (existing) {
      await interaction.editReply({ content: ctx.t("ui.lfg.alreadyOpen", { link: messageLink(guild.id, existing.channelId, existing.messageId) }) });
      return;
    }
    if (!community.createLimit.allow(`${guild.id}:${interaction.user.id}`, Date.now())) {
      await interaction.editReply({ content: ctx.t("ui.lfg.slowDown") });
      return;
    }

    const settings = await community.api.settings(guild.id);
    const channelId = canPostIn(guild, settings.lfgChannelId) ? settings.lfgChannelId : canPostIn(guild, interaction.channelId) ? interaction.channelId : null;
    if (!channelId) {
      if (settings.lfgChannelId) log.warn("lfg: the bot cannot post in the LFG channel", { guild: guild.id });
      await interaction.editReply({ content: ctx.t("ui.lfg.cannotPost") });
      return;
    }

    const mode = interaction.options.getString(optionName("lfg", "mode"), true);
    const lane = interaction.options.getString(optionName("lfg", "lane"));
    const rank = interaction.options.getString(optionName("lfg", "rank"));
    const draft = createLfg(
      {
        messageId: "0",
        guildId: guild.id,
        channelId,
        author: { id: interaction.user.id, badge: await badgeOf(community, interaction.member) },
        mode: (LFG_MODES as readonly string[]).includes(mode) ? mode : "classic",
        lane: lane && (LFG_LANES as readonly string[]).includes(lane) ? lane : null,
        rank: rank && (LFG_RANKS as readonly string[]).includes(rank) ? rank : null,
        slots: clampSlots(interaction.options.getInteger(optionName("lfg", "slots"))),
        note: interaction.options.getString(optionName("lfg", "note")),
      },
      Date.now(),
    );
    const body = lfgMessage(ctx, draft, null, { voice: Boolean(settings.lfgVoiceCategoryId) });
    let messageId: string;
    try {
      ({ id: messageId } = (await interaction.client.rest.post(Routes.channelMessages(channelId), {
        body: { ...body, allowed_mentions: { parse: [] } },
      })) as { id: string });
    } catch (error) {
      log.warn("lfg post failed", { guild: guild.id, error: errorLabel(error) });
      await interaction.editReply({ content: ctx.t("ui.lfg.cannotPost") });
      return;
    }
    await community.lfg.add({ ...draft, messageId });
    await interaction.editReply({ content: ctx.t("ui.lfg.posted", { link: messageLink(guild.id, channelId, messageId) }) });
  },
};

const REFUSALS: Record<string, string> = {
  unknown: "ui.lfg.refused.unknown",
  closed: "ui.lfg.refused.unknown",
  expired: "ui.lfg.refused.expired",
  author: "ui.lfg.refused.author",
  already: "ui.lfg.refused.already",
  full: "ui.lfg.refused.full",
  not_member: "ui.lfg.refused.notMember",
  not_allowed: "ui.lfg.refused.notAllowed",
};

const DONE: Partial<Record<LfgAction, string>> = { join: "ui.lfg.joined", leave: "ui.lfg.left", close: "ui.lfg.closedByYou" };

async function voice(interaction: ButtonInteraction<"cached">, ctx: Context, community: Community, render: Render, guild: Guild): Promise<string> {
  const result = await community.lfg.voice(
    interaction.message.id,
    interaction.user.id,
    (channelId) => guild.channels.cache.has(channelId),
    (post: LfgPost) => community.createVoice(post, `LFG · ${label(ctx, "choices.lfgMode", post.mode)} · ${interaction.member.displayName}`),
    render,
  );
  if (!result.ok) return ctx.t(REFUSALS[result.reason] ?? "ui.lfg.refused.unknown");
  if (!result.channelId) return ctx.t("ui.lfg.voiceFailed");
  return ctx.t("ui.lfg.voiceReady", { channel: `<#${result.channelId}>` });
}

export const lfgButtons: ComponentHandler = {
  prefix: LFG_PREFIX,
  async handle(interaction: ButtonInteraction | StringSelectMenuInteraction, ctx, args) {
    const action = args[0] as LfgAction | undefined;
    const community = ctx.services.community;
    if (!interaction.isButton() || !action || !LFG_ACTIONS.includes(action) || args.length !== 1 || !community || !interaction.inCachedGuild() || interaction.guildId !== community.guildId) {
      await interaction.reply({ content: ctx.t("ui.lfg.refused.unknown"), flags: MessageFlags.Ephemeral });
      return;
    }
    if (!community.clickLimit.allow(`${interaction.guildId}:${interaction.user.id}`, Date.now())) {
      await interaction.reply({ content: ctx.t("ui.lfg.slowDown"), flags: MessageFlags.Ephemeral });
      return;
    }
    // Acknowledged at once: the change waits for any other click on the same post.
    await interaction.deferUpdate();
    const say = (content: string) => interaction.followUp({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
    try {
      const settings = await community.api.settings(interaction.guildId).catch(() => null);
      const render: Render = async (post: LfgPost, closed: LfgCloseReason | null) => {
        await interaction.editReply({ ...lfgMessage(ctx, post, closed, { voice: Boolean(settings?.lfgVoiceCategoryId) }), allowedMentions: { parse: [] } });
        return "ok";
      };
      const messageId = interaction.message.id;
      if (action === "voice") {
        await say(await voice(interaction, ctx, community, render, interaction.guild));
        return;
      }
      let outcome: LfgOutcome;
      if (action === "join") outcome = await community.lfg.join(messageId, { id: interaction.user.id, badge: await badgeOf(community, interaction.member) }, render);
      else if (action === "leave") outcome = await community.lfg.leave(messageId, interaction.user.id, render);
      else outcome = await community.lfg.close(messageId, interaction.user.id, interaction.memberPermissions.has(PermissionFlagsBits.ManageMessages), render);
      if (!outcome.ok) {
        await say(ctx.t(REFUSALS[outcome.reason] ?? "ui.lfg.refused.unknown"));
        return;
      }
      if (outcome.closed === "full") await say(ctx.t("ui.lfg.full"));
      else if (DONE[action]) await say(ctx.t(DONE[action]));
    } catch (error) {
      // The interaction expired, or Discord did not take the answer: logged, never rethrown.
      log.warn("lfg button failed", { guild: interaction.guildId, error: errorLabel(error) });
    }
  },
};
