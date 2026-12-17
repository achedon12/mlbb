import {
  ApplicationIntegrationType,
  InteractionContextType,
  SlashCommandBuilder,
  type APIApplicationCommandOptionChoice,
  type SlashCommandStringOption,
  type SlashCommandUserOption,
} from "discord.js";
import { t } from "../i18n/index.js";

/**
 * Command builders. Names and descriptions come from `i18n/en.json`, in
 * English only (no localizations): a command file never repeats a text.
 */

export function slash(key: string, { guildOnly = false } = {}): SlashCommandBuilder {
  return new SlashCommandBuilder()
    .setName(t(`commands.${key}.name`))
    .setDescription(t(`commands.${key}.description`))
    .setIntegrationTypes(ApplicationIntegrationType.GuildInstall)
    .setContexts(guildOnly ? [InteractionContextType.Guild] : [InteractionContextType.Guild, InteractionContextType.BotDM]);
}

/** English name of an option: what `interaction.options.get*` expects. */
export function optionName(command: string, option: string): string {
  return t(`commands.${command}.options.${option}.name`);
}

export function stringOption(command: string, option: string, { required = false, autocomplete = false, maxLength = 100 } = {}) {
  return (o: SlashCommandStringOption) =>
    o
      .setName(optionName(command, option))
      .setDescription(t(`commands.${command}.options.${option}.description`))
      .setRequired(required)
      .setAutocomplete(autocomplete)
      .setMaxLength(maxLength);
}

/** A member to pick (Discord's user picker), described like the string options. */
export function userOption(command: string, option: string, { required = false } = {}) {
  return (o: SlashCommandUserOption) =>
    o
      .setName(optionName(command, option))
      .setDescription(t(`commands.${command}.options.${option}.description`))
      .setRequired(required);
}

/** Fixed choices of an option, labelled from `choices.<group>.<value>`. */
export function choices(group: string, values: readonly string[]): APIApplicationCommandOptionChoice<string>[] {
  return values.map((value) => ({
    name: t(`choices.${group}.${value}`),
    value,
  }));
}

export function choiceOption(command: string, option: string, group: string, values: readonly string[], required = false) {
  return (o: SlashCommandStringOption) =>
    stringOption(command, option, { required })(o).addChoices(...choices(group, values));
}
