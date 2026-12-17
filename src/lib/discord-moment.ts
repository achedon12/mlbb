/** One invitation per session across all kinds; never after one was followed or for a month after one was closed. */
import { communityInvite } from "./bot/public";
import { readDiscordPopupMemory, readDiscordPopupSession, writeDiscordPopupSession } from "./discord-popup";

export const DISCORD_MOMENTS = ["nickname", "mlbbdle", "quiz", "value", "draft"] as const;
export type DiscordMoment = (typeof DISCORD_MOMENTS)[number];

export function momentAllowed(c: {
  invite: string | null;
  memory: { joined?: boolean; dismissedUntil?: number } | null;
  session: { shown: boolean } | null;
  now: number;
}): boolean {
  if (!c.invite || !c.memory || !c.session) return false;
  if (c.memory.joined || c.session.shown) return false;
  if (c.memory.dismissedUntil !== undefined && c.now < c.memory.dismissedUntil) return false;
  return true;
}

export function claimDiscordMoment(now = Date.now()): boolean {
  const session = readDiscordPopupSession();
  const allowed = momentAllowed({ invite: communityInvite(), memory: readDiscordPopupMemory(), session, now });
  if (allowed && session) writeDiscordPopupSession({ ...session, shown: true });
  return allowed;
}
