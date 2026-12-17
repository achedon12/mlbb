import { NextResponse } from "next/server";
import { voteInput } from "@/lib/community/rules";
import { answer, guardMember, refusedFor, storageFailed } from "@/lib/community/server";
import { toggleVote } from "@/lib/community/store";

/** One vote per account; a second call takes it back. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guarded = await guardMember(request, "vote", voteInput);
  if (guarded instanceof NextResponse) return guarded;
  const { kind, id } = guarded.body;
  try {
    const result = await toggleVote(kind, id, guarded.author);
    return result.ok ? answer({ score: result.score, voted: result.voted }) : refusedFor(result.reason);
  } catch (error) {
    return storageFailed("vote", error, { kind, id });
  }
}
