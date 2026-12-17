import { NextResponse } from "next/server";
import { reportInput } from "@/lib/community/rules";
import { answer, guardMember, refusedFor, storageFailed } from "@/lib/community/server";
import { reportTarget } from "@/lib/community/store";
import { log } from "@/lib/log";

/** One report per account and target. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guarded = await guardMember(request, "report", reportInput);
  if (guarded instanceof NextResponse) return guarded;
  const { body, author } = guarded;
  try {
    const result = await reportTarget(body, author);
    if (result !== "ok") return refusedFor(result);
    await log("info", "community report", { kind: body.kind, id: body.id, reason: body.reason });
    return answer({ ok: true }, 201);
  } catch (error) {
    return storageFailed("report", error, { kind: body.kind, id: body.id });
  }
}
