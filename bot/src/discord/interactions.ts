import { MessageFlags, type ChatInputCommandInteraction, type Interaction, type RepliableInteraction } from "discord.js";
import { errorEmbed, makeView } from "../embeds/common.js";
import { log } from "../log.js";
import { SiteUnavailableError } from "../site/http.js";
import type { Command, ComponentHandler, Context, Services } from "./types.js";

/**
 * Interaction dispatch. Discord gives three seconds for a first answer: every
 * command is deferred before anything else, and
 * autocomplete, which cannot be deferred, gets a hard deadline instead.
 * Errors end as a short ephemeral sentence, never a stack trace.
 */

const AUTOCOMPLETE_DEADLINE_MS = 2500;

function withDeadline<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([promise.catch(() => fallback), new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms).unref())]);
}

/**
 * The member's Discord language as a short code ("es" for es-ES), for the
 * command counts only: the bot answers everyone in English.
 */
export function memberLanguage(interactionLocale: string | null | undefined): string {
  return (interactionLocale ?? "").split("-")[0]!.toLowerCase().slice(0, 8) || "en";
}

export function contextFor(services: Services, campaign: string): Context {
  return { ...makeView(services.config.SITE_URL, campaign), services };
}

async function replyError(interaction: RepliableInteraction, ctx: Context, error: unknown): Promise<void> {
  const embed = errorEmbed(ctx, error instanceof SiteUnavailableError);
  try {
    if (interaction.deferred || interaction.replied) await interaction.editReply({ content: "", embeds: [embed], components: [] });
    else await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  } catch {
    // The interaction expired: nothing left to tell the user.
  }
}

/**
 * For an `instant` command: its first `editReply` is sent as the reply
 * itself, the later ones edit it as usual. Commands keep one way to answer.
 */
export function answerAtOnce(interaction: ChatInputCommandInteraction, ephemeral: boolean): void {
  const edit = interaction.editReply.bind(interaction);
  interaction.editReply = (async (options: Parameters<typeof edit>[0]) => {
    if (interaction.replied || interaction.deferred) return edit(options);
    const payload = typeof options === "string" ? { content: options } : options;
    await interaction.reply({ ...(payload as object), ...(ephemeral ? { flags: MessageFlags.Ephemeral } : {}) } as never);
    return interaction.fetchReply();
  }) as typeof interaction.editReply;
}

export async function handleInteraction(
  interaction: Interaction,
  commands: Map<string, Command>,
  components: ComponentHandler[],
  services: Services,
): Promise<void> {
  if (interaction.isAutocomplete()) {
    const command = commands.get(interaction.commandName);
    if (!command?.autocomplete) return;
    const ctx = contextFor(services, interaction.commandName);
    const choices = await withDeadline(command.autocomplete(interaction, ctx), AUTOCOMPLETE_DEADLINE_MS, []);
    await interaction.respond(choices.slice(0, 25)).catch(() => undefined);
    return;
  }

  if (interaction.isChatInputCommand()) {
    const command = commands.get(interaction.commandName);
    if (!command) return;
    const started = performance.now();
    if (command.instant) answerAtOnce(interaction, command.ephemeral === true);
    else await interaction.deferReply(command.ephemeral ? { flags: MessageFlags.Ephemeral } : {});
    const ctx = contextFor(services, command.key);
    let ok = true;
    try {
      if (command.guildOnly && !interaction.inGuild()) {
        await interaction.editReply({ content: ctx.t("ui.common.guildOnly") });
      } else if (command.supportOnly && (!services.community || interaction.guildId !== services.config.SUPPORT_GUILD_ID)) {
        await interaction.editReply({ content: ctx.t("ui.community.unavailable") });
      } else {
        await command.execute(interaction, ctx);
      }
    } catch (error) {
      ok = false;
      log.error("command failed", { command: command.key, error });
      await replyError(interaction, ctx, error);
    } finally {
      services.logger.record({
        command: command.key,
        guildId: interaction.guildId,
        locale: memberLanguage(interaction.locale),
        durationMs: performance.now() - started,
        ok,
      });
    }
    return;
  }

  if (interaction.isModalSubmit()) {
    const [prefix, ...args] = interaction.customId.split(":");
    const handler = components.find((c) => c.prefix === prefix);
    if (!handler?.modal) return;
    const ctx = contextFor(services, prefix ?? "modal");
    try {
      await handler.modal(interaction, ctx, args);
    } catch (error) {
      log.error("modal failed", { prefix, error });
      await replyError(interaction, ctx, error);
    }
    return;
  }

  if (interaction.isButton() || interaction.isStringSelectMenu()) {
    const [prefix, ...args] = interaction.customId.split(":");
    const handler = components.find((c) => c.prefix === prefix);
    if (!handler) return;
    const ctx = contextFor(services, prefix ?? "component");
    try {
      await handler.handle(interaction, ctx, args);
    } catch (error) {
      log.error("component failed", { prefix, error });
      await replyError(interaction, ctx, error);
    }
  }
}
