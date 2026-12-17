import { NextResponse } from "next/server";
import { z } from "zod";
import { botConfig } from "@/lib/bot/config";
import { isSameOrigin } from "@/lib/bot/dashboard-guard";
import { accountId, currentPlayer, type Player } from "@/lib/community-builds-server";
import { answer, currentDiscordLogin, readJsonBody, refused, storageFailed } from "@/lib/community/server";
import { databaseConfigured } from "@/lib/db";
import { profileDiscordKey } from "@/lib/discord-profile/access";
import { readCardFigures } from "@/lib/discord-profile/read";
import { sealGameToken } from "@/lib/discord-profile/token";
import { identity } from "@/lib/mlbb-auth";
import { forgetCard } from "@/lib/discord-profile/render-cache";
import { cardByAccount, deleteCard, linkCard, refreshCard, setCardOptions } from "@/lib/discord-profile/store";
import { dropLinkedRole, syncLinkedRole } from "@/lib/linked-roles/store";
import { addressOf, limitByMinute } from "@/lib/push-server";
import { tokenCurrent } from "@/lib/session";

/**
 * The player's Discord profile card. POST link/refresh, PATCH options, DELETE (the game account's
 * owner can always take it down). Linked roles follow every change in the background.
 */
export const dynamic = "force-dynamic";

const byAddress = limitByMinute(20);
const byAccount = limitByMinute(6);

const postBody = z.object({ action: z.enum(["link", "refresh"]) });
const patchBody = z.object({ public: z.boolean().optional(), showId: z.boolean().optional() }).refine((b) => b.public !== undefined || b.showId !== undefined);

function gate(request: Request): NextResponse | null {
  if (!databaseConfigured() || !botConfig()) return refused(404, "not found");
  if (!isSameOrigin(request)) return refused(403, "origin refused");
  if (!byAddress(addressOf(request))) return refused(429, "too many requests");
  return null;
}

async function player(): Promise<string | NextResponse> {
  const p: Player = await currentPlayer().catch((): Player => ({ status: "unavailable" }));
  if (p.status === "none") return refused(401, "sign in required");
  if (p.status !== "ok") return refused(503, "unavailable");
  if (!byAccount(p.id)) return refused(429, "too many requests");
  return p.id;
}

function syncCardOf(account: string): void {
  void cardByAccount(account)
    .then((card) => (card ? syncLinkedRole(card.discordKey) : undefined))
    .catch(() => null);
}

export async function POST(request: Request) {
  const refusal = gate(request);
  if (refusal) return refusal;
  const body = await readJsonBody(request, postBody);
  if (body instanceof NextResponse) return body;
  const token = await tokenCurrent();
  if (!token) return refused(401, "sign in required");
  const discord = body.data.action === "link" ? await currentDiscordLogin() : null;
  if (body.data.action === "link" && !discord) return refused(401, "sign in required");

  // A lookup hint only: readCardFigures keeps the figures only if the game answered for the same account.
  const me = identity(token);
  const previous = me.roleId > 0 ? await cardByAccount(accountId(me.roleId, me.zoneId)).catch(() => null) : null;
  const figures = await readCardFigures(token, previous?.snapshot ?? null);
  if (figures.status === "expired") return refused(401, "expired");
  if (figures.status !== "ok") return refused(503, "unavailable");
  const account = accountId(figures.data.roleId, figures.data.zoneId);
  if (!byAccount(account)) return refused(429, "too many requests");
  const sealed = sealGameToken(token);

  try {
    if (discord) {
      const discordKey = profileDiscordKey(discord.id);
      const moved = await linkCard({ discordKey, accountId: account, snapshot: figures.data, token: sealed });
      forgetCard(discordKey);
      for (const key of moved) void dropLinkedRole(key);
      void syncLinkedRole(discordKey);
      return answer({ ok: true });
    }
    if (!(await refreshCard(account, figures.data, new Date(), sealed))) return refused(409, "notLinked");
    syncCardOf(account);
    return answer({ ok: true });
  } catch (error) {
    return storageFailed("profile card save", error);
  }
}

export async function PATCH(request: Request) {
  const refusal = gate(request);
  if (refusal) return refusal;
  const id = await player();
  if (id instanceof NextResponse) return id;
  const body = await readJsonBody(request, patchBody);
  if (body instanceof NextResponse) return body;
  try {
    if (!(await setCardOptions(id, body.data))) return refused(409, "notLinked");
    if (body.data.public !== undefined) syncCardOf(id);
    return answer({ ok: true });
  } catch (error) {
    return storageFailed("profile card options", error);
  }
}

export async function DELETE(request: Request) {
  const refusal = gate(request);
  if (refusal) return refusal;
  const id = await player();
  if (id instanceof NextResponse) return id;
  try {
    const card = await cardByAccount(id);
    if (!card || !(await deleteCard(id))) return refused(409, "notLinked");
    forgetCard(card.discordKey);
    void dropLinkedRole(card.discordKey);
    return answer({ ok: true });
  } catch (error) {
    return storageFailed("profile card delete", error);
  }
}
