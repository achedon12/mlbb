import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { lfgRow, lfgSaveInput, lfgView, MAX_OPEN_LFG } from "@/lib/bot/community";

/**
 * Open `/lfg` posts of the official server. GET: every one, for the bot
 * after a restart (it goes on with the open ones and closes the expired).
 * POST `{ post }`: saved as it now stands; `{ closed: messageId }`: the
 * group closed, forgotten. A post joined by a member with activity of
 * their own (daily games or predictions, not a fresh alt) is credited to
 * its author once, for the activity levels.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** One of these accounts has played a daily game or made a prediction. */
async function activeAccount(ids: string[]): Promise<boolean> {
  const [daily, prediction] = await Promise.all([
    db().dailyResult.findFirst({ where: { discordUserId: { in: ids } }, select: { day: true } }),
    db().prediction.findFirst({ where: { discordUserId: { in: ids } }, select: { matchId: true } }),
  ]);
  return Boolean(daily || prediction);
}

export async function GET(request: Request, { params }: Params) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("lfg list", async () => {
    const rows = await db().lfgPost.findMany({ where: { guildId: id, guild: { leftAt: null } }, orderBy: { createdAt: "asc" }, take: MAX_OPEN_LFG });
    return ok({ posts: rows.flatMap((row) => lfgView(row) ?? []) });
  });
}

export async function POST(request: Request, { params }: Params) {
  const gate = await readSigned(request, lfgSaveInput);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  const body = gate.body;
  return withDatabase("lfg save", async () => {
    if ("closed" in body) {
      await db().lfgPost.deleteMany({ where: { guildId: id, messageId: body.closed } });
      return ok({ ok: true });
    }
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    const { post } = body;
    const exists = await db().lfgPost.findUnique({ where: { messageId: post.messageId }, select: { guildId: true } });
    if (exists && exists.guildId !== id) return refusal(409, "another server's post");
    if (!exists && (await db().lfgPost.count({ where: { guildId: id } })) >= MAX_OPEN_LFG) return refusal(409, "too many posts");
    const row = lfgRow(id, post);
    await db().lfgPost.upsert({ where: { messageId: post.messageId }, create: { messageId: post.messageId, ...row }, update: row });
    const joiners = post.members.map((m) => m.id).filter((m) => m !== post.authorId);
    if (joiners.length && (await activeAccount(joiners))) {
      await db().lfgCredit.createMany({ data: [{ messageId: post.messageId, guildId: id, authorId: post.authorId }], skipDuplicates: true });
    }
    return ok({ ok: true });
  });
}
