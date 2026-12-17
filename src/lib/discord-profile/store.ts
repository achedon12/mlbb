import { db } from "@/lib/db";
import { keptSince } from "./access";
import { readSnapshot, type ProfileSnapshot } from "./snapshot";

/** One row per Discord account and per game account: linking moves the card, never duplicates it. */

export interface StoredCard {
  discordKey: string;
  accountId: string;
  public: boolean;
  showId: boolean;
  snapshot: ProfileSnapshot | null;
  snapshotAt: Date;
}

const select = { discordKey: true, accountId: true, public: true, showId: true, snapshot: true, snapshotAt: true } as const;

function toCard(row: { discordKey: string; accountId: string; public: boolean; showId: boolean; snapshot: unknown; snapshotAt: Date } | null): StoredCard | null {
  return row ? { ...row, snapshot: readSnapshot(row.snapshot) } : null;
}

export async function cardByDiscord(discordKey: string): Promise<StoredCard | null> {
  return toCard(await db().profileCard.findUnique({ where: { discordKey }, select }));
}

export async function cardByAccount(accountId: string): Promise<StoredCard | null> {
  return toCard(await db().profileCard.findUnique({ where: { accountId }, select }));
}

/** Any earlier link of either side is replaced. Returns the Discord keys that lost their card in the move. */
export async function linkCard(o: { discordKey: string; accountId: string; snapshot: ProfileSnapshot; token?: string | null; now?: Date }): Promise<string[]> {
  const now = o.now ?? new Date();
  const token = o.token ?? null;
  return db().$transaction(async (tx) => {
    const same = await tx.profileCard.findUnique({ where: { discordKey: o.discordKey }, select: { accountId: true } });
    if (same?.accountId === o.accountId) {
      await tx.profileCard.update({ where: { discordKey: o.discordKey }, data: { snapshot: o.snapshot, snapshotAt: now, token } });
      return [];
    }
    const moved = await tx.profileCard.findUnique({ where: { accountId: o.accountId }, select: { discordKey: true } });
    await tx.profileCard.deleteMany({ where: { OR: [{ discordKey: o.discordKey }, { accountId: o.accountId }] } });
    await tx.profileCard.create({ data: { discordKey: o.discordKey, accountId: o.accountId, snapshot: o.snapshot, snapshotAt: now, token, linkedAt: now } });
    return moved && moved.discordKey !== o.discordKey ? [moved.discordKey] : [];
  });
}

/** `token` left out keeps the stored one. */
export async function refreshCard(accountId: string, snapshot: ProfileSnapshot, now = new Date(), token?: string | null): Promise<boolean> {
  const data = token === undefined ? { snapshot, snapshotAt: now } : { snapshot, snapshotAt: now, token };
  const { count } = await db().profileCard.updateMany({ where: { accountId }, data });
  return count > 0;
}

export async function cardToken(discordKey: string): Promise<string | null> {
  const row = await db().profileCard.findUnique({ where: { discordKey }, select: { token: true } });
  return row?.token ?? null;
}

export async function setCardToken(accountId: string, token: string | null): Promise<void> {
  await db().profileCard.updateMany({ where: { accountId }, data: { token } });
}

export async function setCardOptions(accountId: string, options: { public?: boolean; showId?: boolean }): Promise<boolean> {
  const { count } = await db().profileCard.updateMany({ where: { accountId }, data: options });
  return count > 0;
}

export async function deleteCard(accountId: string): Promise<boolean> {
  const { count } = await db().profileCard.deleteMany({ where: { accountId } });
  return count > 0;
}

export async function purgeStaleCards(now = Date.now()): Promise<number> {
  const { count } = await db().profileCard.deleteMany({ where: { snapshotAt: { lt: keptSince(now) } } });
  return count;
}
