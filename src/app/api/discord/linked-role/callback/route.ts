import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { botConfig } from "@/lib/bot/config";
import { refused, siteOrigin } from "@/lib/bot/dashboard-guard";
import { acceptCallback } from "@/lib/bot/oauth";
import { cookieOptions, sealSession, SESSION_COOKIE, SESSION_TTL_S } from "@/lib/bot/session";
import { databaseConfigured } from "@/lib/db";
import { profileDiscordKey } from "@/lib/discord-profile/access";
import { exchangeCode, grantUser, LINKED_ROLE_CALLBACK, LINKED_ROLE_COOKIE, LINKED_ROLE_PATH, linkedRoleTarget, type LinkedRoleOutcome } from "@/lib/linked-roles/discord";
import { openLinkedRolePending } from "@/lib/linked-roles/pending";
import { pushLinkedRole, saveGrant } from "@/lib/linked-roles/store";
import { logError } from "@/lib/log";
import { addressOf, limitByMinute } from "@/lib/push-server";

/**
 * Discord sends the member back here from the linked role consent page.
 * The state must match the sealed one, the code is traded with the PKCE
 * verifier, the grant is kept sealed for the Discord account it belongs to,
 * and the card's values are pushed to Discord at once.
 *
 * Official MLBBDex server only: someone outside it gets nothing pushed
 * (`pushLinkedRole` asks the bot) and lands on `?linkedRole=outside`, with
 * the server's invite.
 *
 * Lands on the account page, at the Discord card: `?linkedRole=ok` (values
 * pushed: back to Discord to get the role), `link` (no card yet: link it
 * there, the values follow by themselves), `outside`, or `failed`. The member is also
 * signed in with Discord on the site, as with the login, so linking the card
 * only asks for the game account.
 */
export const dynamic = "force-dynamic";

const allowed = limitByMinute(20);

export async function GET(request: Request) {
  const config = botConfig();
  if (!config || !databaseConfigured()) return refused(404, "not found");
  if (!allowed(addressOf(request))) return refused(429, "too many requests");

  const pending = openLinkedRolePending(config.sessionSecret, (await cookies()).get(LINKED_ROLE_COOKIE)?.value);
  const land = (outcome: LinkedRoleOutcome) => {
    const response = NextResponse.redirect(new URL(linkedRoleTarget(pending?.locale, outcome), siteOrigin(request)), 303);
    response.headers.set("Cache-Control", "private, no-store");
    // Single use: the state and verifier go, whatever the outcome.
    response.cookies.set(LINKED_ROLE_COOKIE, "", cookieOptions(0, LINKED_ROLE_PATH));
    return response;
  };

  const accepted = acceptCallback(pending, new URL(request.url).searchParams);
  if (!accepted) return land("failed");

  try {
    const grant = await exchangeCode({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: `${siteOrigin(request)}${LINKED_ROLE_CALLBACK}`,
      code: accepted.code,
      verifier: accepted.verifier,
    });
    if (!grant) return land("failed");
    const user = await grantUser(grant.access);
    if (!user) return land("failed");
    const discordKey = profileDiscordKey(user.id);
    await saveGrant(config, discordKey, grant, user.id);
    const pushed = await pushLinkedRole(config, discordKey);
    const response = land(pushed === "ok" ? "ok" : pushed === "empty" ? "link" : pushed === "outside" ? "outside" : "failed");
    response.cookies.set(
      SESSION_COOKIE,
      sealSession(config, { id: user.id, name: (user.global_name || user.username).slice(0, 64), avatar: user.avatar ?? null }),
      cookieOptions(SESSION_TTL_S),
    );
    return response;
  } catch (error) {
    await logError("discord linked role failed", error);
    return land("failed");
  }
}
