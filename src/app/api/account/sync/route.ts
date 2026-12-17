import { NextResponse } from "next/server";
import { deleteSync, readSync, saveSync, syncAccountKey, syncInput } from "@/lib/account-sync-server";
import { answer, currentOwner, guardOwner, refused, storageFailed } from "@/lib/community/server";
import { databaseConfigured } from "@/lib/db";
import { addressOf, limitByMinute } from "@/lib/push-server";

/**
 * Progress kept on the account, keyed on the account the request proves (no id in address or body).
 * PUT replaces the copy only if `base` still names the stored one; 409 returns it for merging.
 */
export const dynamic = "force-dynamic";

const reads = limitByMinute(120);

export async function GET(request: Request) {
  if (!databaseConfigured()) return answer({ available: false });
  if (!reads(addressOf(request))) return refused(429, "too many requests");
  const owner = await currentOwner();
  if (owner.status === "none") return answer({ available: true, connected: false });
  if (owner.status === "banned") return refused(403, "banned");
  if (owner.status !== "ok") return refused(503, "login service unavailable");
  try {
    return answer({ available: true, connected: true, account: syncAccountKey(owner.id), sync: await readSync(owner.id) });
  } catch (error) {
    return storageFailed("progress read", error);
  }
}

export async function PUT(request: Request) {
  const guarded = await guardOwner(request, "progress", syncInput);
  if (guarded instanceof NextResponse) return guarded;
  try {
    const result = await saveSync(guarded.owner.id, guarded.body);
    return result.ok ? answer({ sync: result.sync }) : answer({ error: "conflict", sync: result.current }, 409);
  } catch (error) {
    return storageFailed("progress save", error);
  }
}

export async function DELETE(request: Request) {
  const guarded = await guardOwner(request, "progress", null);
  if (guarded instanceof NextResponse) return guarded;
  try {
    await deleteSync(guarded.owner.id);
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return storageFailed("progress delete", error);
  }
}
