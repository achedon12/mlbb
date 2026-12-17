import { NextResponse } from "next/server";
import { threadPath } from "@/lib/community/constants";
import { knownHeroes, threadInput } from "@/lib/community/rules";
import { answer, guardMember, refusedFor, storageFailed } from "@/lib/community/server";
import { createThread } from "@/lib/community/store";
import { heroesBySlug } from "@/lib/data";
import { log } from "@/lib/log";

/** Starts a thread (signed-in players). Word and link filters, rate and daily caps apply. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const guarded = await guardMember(request, "thread", threadInput);
  if (guarded instanceof NextResponse) return guarded;
  const { author, body } = guarded;
  try {
    const result = await createThread({ ...body, heroes: knownHeroes(body.heroes, heroesBySlug) }, author);
    if (!result.ok) return refusedFor(result.reason);
    await log("info", "community thread created", { id: result.value.id, category: result.value.category, author: author.id });
    return answer({ id: result.value.id, path: threadPath(result.value) }, 201);
  } catch (error) {
    return storageFailed("thread creation", error);
  }
}
