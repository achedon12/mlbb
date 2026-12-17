import { z } from "zod";
import { MAX_TEMP_VOICE_HUBS, TEMP_VOICE_MAX_USER_LIMIT, TEMP_VOICE_NAME_MAX } from "./kinds";

const snowflake = z.string().regex(/^\d{17,20}$/);

const CONTROL = /\p{Cc}/u;

/** `{user}` for the member; blank: the bot's default one, in English. */
export const nameTemplate = z
  .string()
  .transform((text) => text.trim())
  .pipe(z.string().max(TEMP_VOICE_NAME_MAX).refine((text) => !CONTROL.test(text), "control characters"))
  .transform((text) => text || null)
  .nullable();

const hubInput = z
  .object({
    channelId: snowflake,
    /** 0: no limit. */
    userLimit: z.number().int().min(0).max(TEMP_VOICE_MAX_USER_LIMIT),
    nameTemplate,
  })
  .strict();

/** Every hub at once: an empty list turns the feature off. */
export const tempVoiceInput = z
  .object({
    hubs: z
      .array(hubInput)
      .max(MAX_TEMP_VOICE_HUBS)
      .refine((hubs) => new Set(hubs.map((h) => h.channelId)).size === hubs.length, "duplicate hub"),
  })
  .strict();
export type TempVoiceInput = z.infer<typeof tempVoiceInput>;
export type TempVoiceHubInput = TempVoiceInput["hubs"][number];

/**
 * Only voice channels the bot reported on this request; an unchanged hub passes even if deleted since, so
 * removing another does not fail.
 */
export function checkTempVoice(
  input: TempVoiceInput,
  voiceChannels: ReadonlySet<string>,
  stored: ReadonlySet<string> = new Set(),
): { ok: true } | { ok: false; field: string } {
  for (const [i, hub] of input.hubs.entries()) {
    if (!voiceChannels.has(hub.channelId) && !stored.has(hub.channelId)) return { ok: false, field: `hubs.${i}.channelId` };
  }
  return { ok: true };
}

export interface TempVoiceHubRow {
  channelId: string;
  userLimit: number;
  nameTemplate: string | null;
}

export interface TempVoiceHubView {
  channelId: string;
  userLimit: number;
  nameTemplate: string | null;
}

export const tempVoiceHubView = (row: TempVoiceHubRow): TempVoiceHubView => ({
  channelId: row.channelId,
  userLimit: Math.min(TEMP_VOICE_MAX_USER_LIMIT, Math.max(0, row.userLimit)),
  nameTemplate: row.nameTemplate,
});

export const tempVoiceRows = (guildId: string, input: TempVoiceInput) =>
  input.hubs.map((h) => ({ guildId, channelId: h.channelId, userLimit: h.userLimit, nameTemplate: h.nameTemplate }));

export const tempVoiceChannelInput = z
  .object({ channelId: snowflake, hubChannelId: snowflake, ownerId: snowflake })
  .strict();

export const tempVoiceForgetInput = z.object({ channelIds: z.array(snowflake).min(1).max(500) }).strict();

/** Far above the bot's own cap (50): a ceiling against a runaway. */
export const MAX_TEMP_VOICE_CHANNELS = 200;
