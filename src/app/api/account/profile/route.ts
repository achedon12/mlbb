import { NextResponse } from "next/server";
import { profileInput, readProfileSettings, saveProfileSettings } from "@/lib/account-sync-server";
import { discordImage } from "@/lib/bot/public";
import { answer, guardOwner, ownerOrRefusal, refused, storageFailed } from "@/lib/community/server";
import { databaseConfigured } from "@/lib/db";
import { addressOf, limitByMinute } from "@/lib/push-server";
import { profileCurrent } from "@/lib/session";

/** Public progress page settings, off by default. Name and picture come from the session, never the body. */
export const dynamic = "force-dynamic";

const reads = limitByMinute(30);

export async function GET(request: Request) {
  if (!databaseConfigured()) return refused(404, "not found");
  if (!reads(addressOf(request))) return refused(429, "too many requests");
  const owner = await ownerOrRefusal();
  if (owner instanceof NextResponse) return owner;
  try {
    return answer(await readProfileSettings(owner.id));
  } catch (error) {
    return storageFailed("profile read", error);
  }
}

export async function PUT(request: Request) {
  const guarded = await guardOwner(request, "profile", profileInput);
  if (guarded instanceof NextResponse) return guarded;
  const { owner, body } = guarded;
  let avatar: string | null = null;
  if (body.public && body.fields.includes("avatar")) {
    if (owner.via === "game") avatar = (await profileCurrent().catch(() => null))?.avatar ?? null;
    else if (owner.discord) avatar = discordImage("avatars", owner.discord.id, owner.discord.avatar, 128);
  }
  try {
    return answer(await saveProfileSettings(owner.id, body, { name: owner.name, avatar }));
  } catch (error) {
    return storageFailed("profile save", error);
  }
}
