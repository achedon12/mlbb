import { NextResponse } from "next/server";
import { isLocale, localeFromHeader } from "@/i18n/config";
import { botConfig } from "@/lib/bot/config";
import { refused, siteOrigin } from "@/lib/bot/dashboard-guard";
import { challengeOf, createState, createVerifier } from "@/lib/bot/oauth";
import { seal } from "@/lib/bot/seal";
import { cookieOptions, OAUTH_TTL_S } from "@/lib/bot/session";
import { LINKED_ROLE_CALLBACK, LINKED_ROLE_COOKIE, LINKED_ROLE_PATH, linkedRoleAuthorizeUrl } from "./discord";
import { addressOf } from "@/lib/push-server";
import { linkedRolePending, type LinkedRolePending } from "./pending";

/**
 * Starts a linked role exchange: a fresh state and PKCE verifier sealed in a
 * ten-minute cookie (scoped to the linked role routes), then Discord's
 * consent page. `join` adds `guilds.join` and is sealed with the state, so
 * the shared callback knows which flow it ends. The language of the page the
 * flow ends on comes from the site's language cookie, else the browser's.
 */
export function startLinkedRole(request: Request, allowed: (address: string) => boolean, join: boolean) {
  const config = botConfig();
  if (!config) return refused(404, "not found");
  if (!allowed(addressOf(request))) return refused(429, "too many requests");
  const chosen = /(?:^|;\s*)langue=([a-z]{2,3})(?:;|$)/.exec(request.headers.get("cookie") ?? "")?.[1];
  const pending: LinkedRolePending = linkedRolePending({
    state: createState(),
    verifier: createVerifier(),
    locale: chosen && isLocale(chosen) ? chosen : (localeFromHeader(request.headers.get("accept-language")) ?? "en"),
    ...(join ? { join: true } : {}),
  });
  const response = NextResponse.redirect(
    linkedRoleAuthorizeUrl({
      clientId: config.clientId,
      redirectUri: `${siteOrigin(request)}${LINKED_ROLE_CALLBACK}`,
      state: pending.state,
      challenge: challengeOf(pending.verifier),
      join,
    }),
  );
  response.headers.set("Cache-Control", "private, no-store");
  response.cookies.set(LINKED_ROLE_COOKIE, seal(config.sessionSecret, "oauth", pending, OAUTH_TTL_S), cookieOptions(OAUTH_TTL_S, LINKED_ROLE_PATH));
  return response;
}
