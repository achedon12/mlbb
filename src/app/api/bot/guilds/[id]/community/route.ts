import { db } from "@/lib/db";
import { ok, readSigned, refusal, withDatabase } from "@/lib/bot/internal";
import { isSnowflake } from "@/lib/bot/public";
import { communityInput, communityView, communityWrite } from "@/lib/bot/community";

/**
 * A server's community settings (`/lfg` channel and voice category,
 * welcome onboarding, the self-assignable roles kept by id, the community
 * events' channels), read and written by the bot (`/community`); the
 * dashboard writes the same columns. Unknown server: 404.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const SELECT = {
  lfgChannelId: true,
  lfgVoiceCategoryId: true,
  onboardingChannelId: true,
  onboardingDm: true,
  onboardingRoles: true,
  predictionsChannelId: true,
  weeklyChampionsChannelId: true,
  tierVoteChannelId: true,
  weeklyChallengeChannelId: true,
} as const;

export async function GET(request: Request, { params }: Params) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("community read", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { settings: { select: SELECT } } });
    if (!guild) return refusal(404, "unknown server");
    return ok(communityView(guild.settings));
  });
}

export async function POST(request: Request, { params }: Params) {
  const gate = await readSigned(request, communityInput);
  if (gate instanceof Response) return gate;
  const { id } = await params;
  if (!isSnowflake(id)) return refusal(400, "invalid server id");
  return withDatabase("community write", async () => {
    const guild = await db().guild.findUnique({ where: { id }, select: { leftAt: true } });
    if (!guild || guild.leftAt) return refusal(404, "unknown server");
    const write = communityWrite(gate.body);
    const saved = await db().guildSettings.upsert({
      where: { guildId: id },
      create: { guildId: id, ...write },
      update: write,
      select: SELECT,
    });
    return ok(communityView(saved));
  });
}
