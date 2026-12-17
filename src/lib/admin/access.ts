import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { botConfig, isSuperAdmin, type BotConfig } from "@/lib/bot/config";
import { openSession, SESSION_COOKIE, type DiscordSession } from "@/lib/bot/session";

/**
 * Who may see the admin panels (`/bot/admin`, `/account/admin`): a Discord
 * login whose id is in BOT_SUPER_ADMIN_IDS, read from the sealed session
 * cookie and checked again by every page and every route, on the server.
 *
 * The site's other login, the game account, never opens them: it proves a
 * player owns a game account, which says nothing about running the site. An
 * admin signed in with both sees the entry on their account page because of
 * the Discord login alone.
 */
export type AdminGate =
  | { state: "admin"; config: BotConfig; user: DiscordSession }
  /** No valid Discord login. */
  | { state: "signedOut" }
  /** Signed in, not an admin; or the bot side (and its login) is not configured. */
  | { state: "refused" };

export async function adminGate(): Promise<AdminGate> {
  const config = botConfig();
  if (!config) return { state: "refused" };
  const user = openSession(config, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) return { state: "signedOut" };
  return isSuperAdmin(config, user.id) ? { state: "admin", config, user } : { state: "refused" };
}

/** The admin behind this request, or null: for what is merely left out of a page for everyone else. */
export async function currentAdmin(): Promise<Extract<AdminGate, { state: "admin" }> | null> {
  const gate = await adminGate();
  return gate.state === "admin" ? gate : null;
}

/** The admin behind this request, or the same 404 as a missing page. */
export async function requireAdmin(): Promise<Extract<AdminGate, { state: "admin" }>> {
  return (await currentAdmin()) ?? notFound();
}
