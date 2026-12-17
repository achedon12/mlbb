import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { profile } from "@/lib/mlbb-auth";
import { addressOf, limitByMinute, sameSecret } from "@/lib/push-server";
import { tokenCurrent } from "@/lib/session";
import { site } from "@/lib/site";
import { MAX_BODY_BYTES, isSameOrigin, type StoredBuild } from "./community-builds";
import { listBuilds } from "./community-builds-store";

/** Kept apart from the storage so its tests need neither cookies nor the login service. */

export type Player = { status: "ok"; id: string; name: string } | { status: "none" } | { status: "unavailable" };

/** A hash, never the ids themselves; stable so a vote stays tied to its account. */
export const accountId = (roleId: number, zoneId: number) =>
  createHash("sha256").update(`mlbb-builds:${zoneId}:${roleId}`).digest("hex").slice(0, 24);

/** The token's signature is not ours to check: each is confirmed once via the login service, cached under a hash. */
const CONFIRMED = new Map<string, { until: number; player: Player }>();
const CONFIRMED_TTL_MS = 5 * 60_000;
const CONFIRMED_MAX = 1_000;

export async function currentPlayer(): Promise<Player> {
  const token = await tokenCurrent();
  if (!token) return { status: "none" };
  const key = createHash("sha256").update(token).digest("base64url");
  const now = Date.now();
  const known = CONFIRMED.get(key);
  if (known && known.until > now) return known.player;

  const result = await profile(token);
  if (result.status === "expired") return { status: "none" };
  if (result.status !== "ok" || !result.data.roleId) return { status: "unavailable" };
  const player: Player = {
    status: "ok",
    id: accountId(result.data.roleId, result.data.zoneId),
    name: result.data.name.slice(0, 40) || "?",
  };
  if (CONFIRMED.size >= CONFIRMED_MAX) CONFIRMED.clear();
  CONFIRMED.set(key, { until: now + CONFIRMED_TTL_MS, player });
  return player;
}

/** Null for visitors, and when the login service is down. */
export async function viewerId(): Promise<string | null> {
  const player = await currentPlayer().catch((): Player => ({ status: "unavailable" }));
  return player.status === "ok" ? player.id : null;
}

/** Read once per request, outside of rendering. */
export async function viewerAndTime(): Promise<{ viewer: string | null; now: number }> {
  return { viewer: await viewerId(), now: Date.now() };
}

export async function readCommunity(): Promise<{ builds: StoredBuild[] | null; viewer: string | null; now: number }> {
  const [builds, context] = await Promise.all([listBuilds().catch(() => null), viewerAndTime()]);
  return { builds, ...context };
}

/** Without a token of at least 24 characters configured, nobody is admin. */
export function isAdmin(request: Request): boolean {
  const token = process.env.BUILDS_ADMIN_TOKEN?.trim() ?? "";
  if (token.length < 24) return false;
  const given = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1] ?? "";
  return given.length > 0 && sameSecret(given, token);
}

export const allowIp = limitByMinute(20);
export const allowVote = limitByMinute(30);
/** The daily cap is enforced by the storage. */
export const allowPublish = limitByMinute(3);

export const ipOf = addressOf;

export const NO_STORE = { "Cache-Control": "private, no-store" };
export const refused = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });

const PUBLIC_HOST = new URL(site.url).host;

export async function guardMutation(request: Request, withBody: boolean): Promise<{ body: unknown } | NextResponse> {
  if (!isSameOrigin(request.headers, [PUBLIC_HOST])) return refused(403, "origin refused");
  if (!allowIp(ipOf(request))) return refused(429, "too many requests");
  if (!withBody) return { body: null };
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return refused(415, "JSON expected");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return refused(413, "body too large");
  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return refused(413, "body too large");
  try {
    return { body: JSON.parse(raw) as unknown };
  } catch {
    return refused(400, "invalid JSON");
  }
}
