import { NextResponse } from "next/server";
import { answer, currentMember, guardMember, refused, refusedFor, storageFailed } from "@/lib/community/server";
import { heroesBySlug } from "@/lib/data";
import { databaseConfigured } from "@/lib/db";
import { log } from "@/lib/log";
import { addressOf, limitByMinute } from "@/lib/push-server";
import { reviewInput, SKIN_ID } from "@/lib/skin-reviews/input";
import { deleteReview, heroReviews, saveReview } from "@/lib/skin-reviews/store";

/** Players' ratings of a hero's skins (GET), and the signed-in member's own vote (POST changes it, DELETE takes it back). */
export const dynamic = "force-dynamic";

const reads = limitByMinute(60);

export async function GET(request: Request) {
  if (!databaseConfigured()) return refused(404, "not found");
  if (!reads(addressOf(request))) return refused(429, "too many requests");
  const hero = new URL(request.url).searchParams.get("hero") ?? "";
  if (!heroesBySlug.has(hero)) return refused(404, "unknown");
  const member = await currentMember().catch(() => ({ status: "unavailable" }) as const);
  const viewer = member.status === "ok" ? member.author.id : null;
  try {
    return answer({ ...(await heroReviews(hero, viewer)), signedIn: member.status !== "none" });
  } catch (error) {
    return storageFailed("skin reviews read", error, { hero });
  }
}

export async function POST(request: Request) {
  const guarded = await guardMember(request, "review", reviewInput);
  if (guarded instanceof NextResponse) return guarded;
  const { body, author } = guarded;
  try {
    const result = await saveReview(body, author);
    if (!result.ok) return refusedFor(result.reason);
    await log("info", "skin review", { skinId: body.skinId, rating: body.rating, comment: body.comment !== null });
    return answer({ summary: result.summary });
  } catch (error) {
    return storageFailed("skin review", error, { skinId: body.skinId });
  }
}

export async function DELETE(request: Request) {
  const guarded = await guardMember(request, "review", null);
  if (guarded instanceof NextResponse) return guarded;
  const skinId = new URL(request.url).searchParams.get("skinId") ?? "";
  if (!SKIN_ID.test(skinId)) return refused(400, "skinId");
  try {
    const result = await deleteReview(skinId, guarded.author.id);
    return result === "ok" ? new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } }) : refusedFor(result);
  } catch (error) {
    return storageFailed("skin review delete", error, { skinId });
  }
}
