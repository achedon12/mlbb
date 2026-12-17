import { NextResponse } from "next/server";
import { answer, guardLink, refusedFor, storageFailed } from "@/lib/community/server";
import { linkAccounts, unlinkAccounts } from "@/lib/community/store";

/** Links (POST) or unlinks (DELETE) this browser's Discord and game logins; both must be present on the request. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guarded = await guardLink(request);
  if (guarded instanceof NextResponse) return guarded;
  try {
    const result = await linkAccounts(guarded.game, guarded.discord);
    return result === "ok" ? answer({ ok: true }) : refusedFor(result);
  } catch (error) {
    return storageFailed("link", error);
  }
}

export async function DELETE(request: Request) {
  const guarded = await guardLink(request);
  if (guarded instanceof NextResponse) return guarded;
  try {
    const result = await unlinkAccounts(guarded.game, guarded.discord);
    return result === "ok" ? answer({ ok: true }) : refusedFor(result);
  } catch (error) {
    return storageFailed("unlink", error);
  }
}
