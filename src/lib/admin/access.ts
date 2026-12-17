import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { botConfig, isSuperAdmin, type BotConfig } from "@/lib/bot/config";
import { openSession, SESSION_COOKIE, type DiscordSession } from "@/lib/bot/session";

/** A Discord super admin only: the game login proves account ownership, which says nothing about running the site. */
export type AdminGate =
  | { state: "admin"; config: BotConfig; user: DiscordSession }
  | { state: "signedOut" }
  /** Also when the bot side (and its login) is not configured. */
  | { state: "refused" };

export async function adminGate(): Promise<AdminGate> {
  const config = botConfig();
  if (!config) return { state: "refused" };
  const user = openSession(config, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) return { state: "signedOut" };
  return isSuperAdmin(config, user.id) ? { state: "admin", config, user } : { state: "refused" };
}

/** For what is merely left out of a page for everyone else. */
export async function currentAdmin(): Promise<Extract<AdminGate, { state: "admin" }> | null> {
  const gate = await adminGate();
  return gate.state === "admin" ? gate : null;
}

/** Otherwise the same 404 as a missing page. */
export async function requireAdmin(): Promise<Extract<AdminGate, { state: "admin" }>> {
  return (await currentAdmin()) ?? notFound();
}
