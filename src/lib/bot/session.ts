import { cookies } from "next/headers";
import { z } from "zod";
import { LOCALES } from "@/i18n/config";
import type { BotConfig } from "./config";
import { seal, unseal } from "./seal";
import { DISCORD_COOKIE } from "@/lib/sign-in-gate";

/**
 * Sealed cookie with the id, display name and avatar hash only; the OAuth state and verifier live in a second
 * sealed cookie.
 */

export const SESSION_COOKIE = DISCORD_COOKIE;
export const OAUTH_COOKIE = "mlbbdex_discord_oauth";
export const SESSION_TTL_S = 7 * 24 * 3600;
export const OAUTH_TTL_S = 10 * 60;
export const OAUTH_PATH = "/api/discord/callback";

export const sessionShape = z.object({
  id: z.string().regex(/^\d{17,20}$/),
  name: z.string().min(1).max(64),
  avatar: z.string().max(64).nullable(),
});
export type DiscordSession = z.infer<typeof sessionShape>;

/** A fixed page of the site, never an address from the request. */
export const oauthShape = z.object({
  state: z.string(),
  verifier: z.string(),
  locale: z.enum(LOCALES),
  next: z.enum(["dashboard", "admin", "moderation", "community", "account", "progress"]),
  back: z.string().max(240).optional(),
});
export type OAuthPending = z.infer<typeof oauthShape>;

export const cookieOptions = (maxAge: number, path = "/") =>
  ({ httpOnly: true, secure: true, sameSite: "lax", path, maxAge }) as const;

export function sealSession(config: Pick<BotConfig, "sessionSecret">, session: DiscordSession): string {
  return seal(config.sessionSecret, "session", session, SESSION_TTL_S);
}

export function openSession(config: Pick<BotConfig, "sessionSecret">, value: string | undefined): DiscordSession | null {
  const parsed = sessionShape.safeParse(unseal(config.sessionSecret, "session", value));
  return parsed.success ? parsed.data : null;
}

export function openOAuth(config: Pick<BotConfig, "sessionSecret">, value: string | undefined): OAuthPending | null {
  const parsed = oauthShape.safeParse(unseal(config.sessionSecret, "oauth", value));
  return parsed.success ? parsed.data : null;
}

/** Reading cookies makes the page dynamic. */
export async function currentDiscordUser(config: BotConfig): Promise<DiscordSession | null> {
  return openSession(config, (await cookies()).get(SESSION_COOKIE)?.value);
}
