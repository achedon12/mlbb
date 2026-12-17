import { NextResponse } from "next/server";
import { idParam, knownHeroes, threadEdit } from "@/lib/community/rules";
import { answer, guardMember, refused, refusedFor, storageFailed } from "@/lib/community/server";
import { deleteThread, editThread } from "@/lib/community/store";
import { heroesBySlug } from "@/lib/data";

/** A thread, by its author: edit within an hour, delete within a day. */
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const guarded = await guardMember(request, "edit", threadEdit);
  if (guarded instanceof NextResponse) return guarded;
  const id = idParam((await params).id);
  if (!id) return refused(404, "unknown");
  try {
    const body = { ...guarded.body, heroes: knownHeroes(guarded.body.heroes, heroesBySlug) };
    const result = await editThread(id, body, guarded.author);
    return result === "ok" ? answer({ ok: true }) : refusedFor(result);
  } catch (error) {
    return storageFailed("thread edit", error, { id });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const guarded = await guardMember(request, "edit", null);
  if (guarded instanceof NextResponse) return guarded;
  const id = idParam((await params).id);
  if (!id) return refused(404, "unknown");
  try {
    const result = await deleteThread(id, guarded.author);
    return result === "ok" ? new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } }) : refusedFor(result);
  } catch (error) {
    return storageFailed("thread deletion", error, { id });
  }
}
