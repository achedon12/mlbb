import { z } from "zod";
import { isLocale, type Locale } from "@/i18n/config";
import { AUTHORIZE_URL, DISCORD_API, discordUser, type DiscordUser } from "@/lib/bot/oauth";
import { seal, unseal } from "@/lib/bot/seal";
import type { RoleConnectionBody } from "./metadata";

/**
 * Discord's side of the linked roles: the OAuth grant (scopes `identify` and
 * `role_connections.write`, authorization code with PKCE like the login),
 * its renewal, and the push of the player's values.
 *
 * Unlike the login, this grant is kept: the values must follow the card when
 * its figures change, long after the player went through the flow. It is
 * stored sealed (AES-256-GCM, its own purpose of `BOT_SESSION_SECRET`), never
 * logged, never sent anywhere but Discord (and, for "join with roles", to the
 * bot on the internal network, which adds the member with it).
 */

export const LINKED_ROLE_SCOPE = "identify role_connections.write";
/** "Join with roles": the same grant, plus `guilds.join` for the bot to add the member to the official server. */
export const LINKED_ROLE_JOIN_SCOPE = "identify guilds.join role_connections.write";

/** The OAuth exchange of the linked role flow: its own cookie, sent only to its own routes. */
export const LINKED_ROLE_COOKIE = "mlbbdex_discord_linked_role";
export { LINKED_ROLE_CALLBACK, LINKED_ROLE_JOIN, LINKED_ROLE_PATH } from "./paths";

export function linkedRoleAuthorizeUrl(o: { clientId: string; redirectUri: string; state: string; challenge: string; join?: boolean }): string {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", o.clientId);
  url.searchParams.set("scope", o.join ? LINKED_ROLE_JOIN_SCOPE : LINKED_ROLE_SCOPE);
  url.searchParams.set("redirect_uri", o.redirectUri);
  url.searchParams.set("state", o.state);
  url.searchParams.set("code_challenge", o.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/**
 * What the flow ends on, shown by the account page (`?linkedRole=`).
 * `outside`: not in the official server. From "join with roles": `joined`
 * (in the server, no card yet) and `joinFailed`.
 */
export const LINKED_ROLE_OUTCOMES = ["ok", "link", "outside", "failed", "joined", "joinFailed"] as const;
export type LinkedRoleOutcome = (typeof LINKED_ROLE_OUTCOMES)[number];

/**
 * Where the flow lands: the account page, at the Discord card, in the
 * player's language. `link` when there is no card yet: the card section is
 * where they link it, and the role follows as soon as they do.
 */
export function linkedRoleTarget(locale: string | undefined, outcome: LinkedRoleOutcome): string {
  const lang: Locale = locale && isLocale(locale) ? locale : "en";
  return `/${lang}/account?linkedRole=${outcome}#discord-card`;
}

/**
 * Where "join with roles" ends: the official server in Discord when the
 * values are pushed, else the account page. `guild` comes from the bot.
 */
export function joinTarget(locale: string | undefined, outcome: "ok" | "empty" | "outside" | "none" | "failed", guild: string | null): string {
  if (outcome === "ok" && guild && /^\d{17,20}$/.test(guild)) return `https://discord.com/channels/${guild}`;
  return linkedRoleTarget(locale, outcome === "ok" ? "ok" : outcome === "empty" ? "joined" : "joinFailed");
}

/** The grant as kept: refresh token, access token and its expiry (seconds). */
export const grantShape = z.object({
  refresh: z.string().min(1).max(500),
  access: z.string().min(1).max(500),
  exp: z.number().int().positive(),
});
export type Grant = z.infer<typeof grantShape>;

/** Discord refresh tokens do not say when they expire: a sealed one is kept this long, renewed at every use. */
export const GRANT_TTL_S = 180 * 86_400;

export const sealGrant = (secret: string, grant: Grant, now = Date.now()) => seal(secret, "roleConnection", grant, GRANT_TTL_S, now);

export function openGrant(secret: string, sealed: string | null | undefined, now = Date.now()): Grant | null {
  const parsed = grantShape.safeParse(unseal(secret, "roleConnection", sealed, now));
  return parsed.success ? parsed.data : null;
}

/** An access token close to its end is renewed first: a minute of margin. */
export const grantUsable = (grant: Grant, now = Date.now()) => grant.exp - 60 > Math.floor(now / 1000);

const tokenAnswer = z.object({
  access_token: z.string().min(1).max(500),
  refresh_token: z.string().min(1).max(500),
  expires_in: z.number().int().positive().max(366 * 86_400),
  scope: z.string().max(200),
});

/**
 * The grant out of Discord's token answer, or null: malformed, or without
 * `role_connections.write` (the player unticked it on the consent page).
 */
export function grantOf(body: unknown, now = Date.now()): Grant | null {
  const parsed = tokenAnswer.safeParse(body);
  if (!parsed.success || !parsed.data.scope.split(" ").includes("role_connections.write")) return null;
  return { refresh: parsed.data.refresh_token, access: parsed.data.access_token, exp: Math.floor(now / 1000) + parsed.data.expires_in };
}

const TIMEOUT_MS = 8_000;

async function token(params: Record<string, string>): Promise<Grant | null> {
  const response = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;
  return grantOf(await response.json().catch(() => null));
}

/** Trades the callback's code (with the PKCE verifier) for a grant. */
export function exchangeCode(o: { clientId: string; clientSecret: string; redirectUri: string; code: string; verifier: string }): Promise<Grant | null> {
  return token({
    grant_type: "authorization_code",
    code: o.code,
    redirect_uri: o.redirectUri,
    client_id: o.clientId,
    client_secret: o.clientSecret,
    code_verifier: o.verifier,
  });
}

/** A new grant from the refresh token (Discord rotates it), or null when Discord refused it (revoked). */
export function renewGrant(o: { clientId: string; clientSecret: string; refresh: string }): Promise<Grant | null> {
  return token({ grant_type: "refresh_token", refresh_token: o.refresh, client_id: o.clientId, client_secret: o.clientSecret });
}

/** Who granted it. */
export async function grantUser(access: string): Promise<DiscordUser | null> {
  const response = await fetch(`${DISCORD_API}/users/@me`, {
    headers: { Authorization: `Bearer ${access}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const user = discordUser.safeParse(await response.json().catch(() => null));
  return user.success ? user.data : null;
}

/**
 * Pushes the player's values. `revoked` when Discord no longer honours the
 * token (the player removed the app from their authorized apps): the grant
 * is then forgotten.
 */
export async function putRoleConnection(clientId: string, access: string, body: RoleConnectionBody): Promise<"ok" | "revoked" | "failed"> {
  const response = await fetch(`${DISCORD_API}/users/@me/applications/${clientId}/role-connection`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.ok) return "ok";
  return response.status === 401 || response.status === 403 ? "revoked" : "failed";
}

/** Removes the connection from the member's profile (and the linked roles that need it). */
export async function deleteRoleConnection(clientId: string, access: string): Promise<boolean> {
  const response = await fetch(`${DISCORD_API}/users/@me/applications/${clientId}/role-connection`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${access}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return response.ok;
}
