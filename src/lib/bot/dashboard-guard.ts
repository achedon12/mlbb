import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { clientAddress } from "@/lib/client-address";
import { addressOf, limitByMinute } from "@/lib/push-server";
import { readCapped } from "@/lib/read-body";
import { site } from "@/lib/site";
import { canManage, guildChannels, type GuildLists } from "./client";
import { botConfig, type BotConfig } from "./config";
import { isSnowflake } from "./public";
import { openSession, SESSION_COOKIE, type DiscordSession } from "./session";

/**
 * SameSite=Lax plus an explicit Origin check; `Sec-Fetch-Site` must be `same-origin`, so a sibling subdomain is
 * refused too.
 */

const NO_STORE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
export const refused = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });
export const answer = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: NO_STORE });

const MAX_BODY = 16 * 1024;
const allowed = limitByMinute(30);

/**
 * Listing a user's servers costs the bot one Discord REST call per server: unthrottled, one looping account
 * would starve everyone.
 */
export const DASHBOARD_READS_PER_USER = 20;
export const DASHBOARD_READS_PER_ADDRESS = 60;
const readsByUser = limitByMinute(DASHBOARD_READS_PER_USER);
const readsByAddress = limitByMinute(DASHBOARD_READS_PER_ADDRESS);

/** Both windows count the view, whatever the other says. */
export function dashboardReadAllowed(userId: string, address: string): boolean {
  const user = readsByUser(userId);
  const fromAddress = readsByAddress(address);
  return user && fromAddress;
}

export async function dashboardPageAllowed(userId: string): Promise<boolean> {
  return dashboardReadAllowed(userId, clientAddress(await headers()) ?? "unknown");
}

/** A missing Origin is refused on a mutation. */
export function originAllowed(origin: string | null, siteUrl: string, requestUrl: string, production: boolean): boolean {
  if (!origin) return false;
  let given: string;
  try {
    given = new URL(origin).origin;
  } catch {
    return false;
  }
  if (given === new URL(siteUrl).origin) return true;
  return !production && given === new URL(requestUrl).origin;
}

/** "none" in Sec-Fetch-Site is a typed address or a bookmark: never a mutation. */
export function sameOriginRequest(headers: Headers, siteUrl: string, requestUrl: string, production: boolean): boolean {
  if (!originAllowed(headers.get("origin"), siteUrl, requestUrl, production)) return false;
  const fetchSite = headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin";
}

export const isSameOrigin = (request: Request) =>
  sameOriginRequest(request.headers, site.url, request.url, process.env.NODE_ENV === "production");

type Guarded<T> = { config: BotConfig; user: DiscordSession; body: T } | NextResponse;

export async function guardDashboard<S extends z.ZodType>(request: Request, schema: S | null): Promise<Guarded<z.infer<S>>> {
  const config = botConfig();
  if (!config) return refused(404, "not found");
  if (!isSameOrigin(request)) return refused(403, "origin refused");
  if (!allowed(addressOf(request))) return refused(429, "too many requests");
  const user = openSession(config, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) return refused(401, "not signed in");
  if (!schema) return { config, user, body: undefined as z.infer<S> };

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return refused(415, "JSON expected");
  const raw = await readCapped(request, MAX_BODY);
  if (raw === null) return refused(413, "body too large");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return refused(400, "invalid JSON");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return refused(400, "invalid request");
  return { config, user, body: parsed.data };
}

/** The container sees itself as http://0.0.0.0:3001. Never a value from the query string. */
export function siteOrigin(request: Request): string {
  return process.env.NODE_ENV === "production" ? new URL(site.url).origin : new URL(request.url).origin;
}

export const redirectUri = (request: Request) => `${siteOrigin(request)}/api/discord/callback`;

/** The id comes from the route path and is the only one read and written, so a body can never name another server. */
export async function authorizeGuild(
  config: BotConfig,
  guildId: string,
  userId: string,
): Promise<GuildLists | NextResponse> {
  if (!isSnowflake(guildId)) return refused(400, "invalid server id");
  if (!(await canManage(config, guildId, userId))) return refused(403, "not allowed");
  return guildChannels(config, guildId);
}
