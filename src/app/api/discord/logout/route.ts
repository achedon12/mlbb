import { isLocale } from "@/i18n/config";
import { NextResponse } from "next/server";
import { botConfig } from "@/lib/bot/config";
import { isSameOrigin, refused, siteOrigin } from "@/lib/bot/dashboard-guard";
import { isCommunityReturn } from "@/lib/bot/oauth";
import { cookieOptions, SESSION_COOKIE } from "@/lib/bot/session";
import { readCapped } from "@/lib/read-body";

/** Same-origin POST only. The service worker drops its cached signed-in pages as this request goes by. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!botConfig()) return refused(404, "not found");
  if (!isSameOrigin(request)) return refused(403, "origin refused");
  const raw = await readCapped(request, 1024);
  const form = new URLSearchParams(raw ?? "");
  const locale = form.get("locale") ?? "en";
  // Back to the community page it came from (fixed shape, see `COMMUNITY_RETURN`), or the sign-in page.
  const back = form.get("back");
  const page = isCommunityReturn(back) ? back : back === "/login" ? "/login" : "/bot";
  const response = NextResponse.redirect(new URL(`/${isLocale(locale) ? locale : "en"}${page}`, siteOrigin(request)), 303);
  response.headers.set("Cache-Control", "private, no-store");
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  return response;
}
