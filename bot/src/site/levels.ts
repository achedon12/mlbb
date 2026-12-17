import { z } from "zod";
import type { SiteRequester } from "./community.js";
import { anyBody, snowflake } from "./schemas.js";

/**
 * The site's side of the activity levels and streak reminders
 * (`/api/bot/levels`, `/api/bot/streaks`, `/api/bot/guilds/:id/levels`).
 * Zod only, nothing of discord.js: the site's tests can parse its answers.
 */

const level = {
  level: z.number().int(),
  xp: z.number().int(),
  levelXp: z.number().int(),
  nextXp: z.number().int(),
  milestone: z.number().int(),
};

export const memberActivity = z.object({
  ...level,
  streak: z.object({ days: z.number().int(), playedToday: z.boolean() }),
  reminders: z.boolean().catch(true),
});
export type MemberActivity = z.infer<typeof memberActivity>;

const boardEntry = z.object({ rank: z.number().int(), discordUserId: z.string(), level: z.number().int(), xp: z.number().int() });
export const levelBoard = z.object({ entries: z.array(boardEntry), me: boardEntry.nullable(), members: z.number().int() });
export type LevelBoard = z.infer<typeof levelBoard>;

const roles = z.record(z.string(), z.string()).catch({});

export const levelSync = z.object({
  guilds: z.array(z.object({ guildId: snowflake, channelId: snowflake.nullable().catch(null), roles })),
  changes: z.array(
    z.object({ guildId: snowflake, discordUserId: snowflake, level: z.number().int(), milestone: z.number().int(), announce: z.boolean() }),
  ),
});
export type LevelSync = z.infer<typeof levelSync>;
export type LevelChange = LevelSync["changes"][number];

export const levelsSettings = z.object({
  on: z.boolean(),
  channelId: snowflake.nullable(),
  streakReminders: z.boolean(),
  roles,
});
export type LevelsSettings = z.infer<typeof levelsSettings>;

export const remindersDue = z.object({
  due: z.array(z.object({ discordUserId: snowflake, streak: z.number().int(), guildId: snowflake, channelId: snowflake.nullable().catch(null) })),
});
export type ReminderDue = z.infer<typeof remindersDue>["due"][number];

export function levelsApi(site: SiteRequester) {
  return {
    member: (user: string) => site.request("GET", `/api/bot/levels?user=${user}`, memberActivity),
    board: (guildId: string, user: string, home: boolean) =>
      site.request("GET", `/api/bot/levels?guild=${guildId}&user=${user}${home ? "&home=1" : ""}`, levelBoard),
    sync: (home: string | null) => site.request("POST", "/api/bot/levels", levelSync, { action: "sync", home }, 30_000),
    done: (guildId: string, user: string, milestone: number) => site.request("POST", "/api/bot/levels", anyBody, { action: "done", guildId, user, milestone }),
    release: (guildId: string, user: string) => site.request("POST", "/api/bot/levels", anyBody, { action: "release", guildId, user }),
    settings: (guildId: string) => site.request("GET", `/api/bot/guilds/${guildId}/levels`, levelsSettings),
    update: (guildId: string, patch: Partial<Omit<LevelsSettings, "roles">> & { roles?: Record<string, string> }) =>
      site.request("POST", `/api/bot/guilds/${guildId}/levels`, levelsSettings, patch),
    due: async () => (await site.request("GET", "/api/bot/streaks", remindersDue)).due,
    claimReminder: async (user: string, day: string) =>
      (await site.request("POST", "/api/bot/streaks", z.object({ claimed: z.boolean() }), { action: "claim", user, day })).claimed,
    setReminders: (user: string, on: boolean) => site.request("POST", "/api/bot/streaks", anyBody, { action: "set", user, on }),
  };
}
export type LevelsApi = ReturnType<typeof levelsApi>;
