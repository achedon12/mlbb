import { NextResponse } from "next/server";
import { currentDiscordLogin } from "@/lib/community/server";
import { confirmedProfile, sessionPlayer, type StateSession } from "@/lib/session";
import type { Session } from "@/lib/session-client";

/** Session state for the header, read after rendering so content pages stay static. */
export const dynamic = "force-dynamic";

export async function GET() {
  const session: StateSession = await sessionPlayer().catch((): StateSession => ({ state: "missing" }));
  const pseudo =
    session.state === "ok" ? session.profile.name : session.state === "unavailable" ? session.lastKnown?.name : undefined;
  const discord = session.state === "ok" || pseudo ? null : await currentDiscordLogin().catch(() => null);
  const known = confirmedProfile(session);
  const figures = known ? { rank: known.rankCurrent, level: known.level } : {};

  const body: Session =
    session.state === "ok"
      ? { connected: true, pseudo: session.profile.name, ...figures }
      : session.state === "unavailable"
        ? { connected: true, unavailable: true, ...(pseudo ? { pseudo } : {}), ...(discord ? { discord: discord.name.slice(0, 40) } : {}), ...figures }
        : discord
          ? { connected: false, discord: discord.name.slice(0, 40) }
          : { connected: false };

  return NextResponse.json(body, { headers: { "Cache-Control": "private, no-store" } });
}
