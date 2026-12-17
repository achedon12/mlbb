import { z } from "zod";
import { ok, readSigned, withDatabase } from "@/lib/bot/internal";
import { snowflake } from "@/lib/bot/settings";
import { claimReminder, remindersDue, setReminders } from "@/lib/community-levels/store";
import { isValidDay } from "@/lib/quiz";

/**
 * Daily game streak reminders, for the bot. GET: today's members to remind.
 * POST `claim`: taken before the DM, once per member and day; `set`: a
 * member turns their reminders on or off.
 */
export const dynamic = "force-dynamic";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("claim"), user: snowflake, day: z.string().refine(isValidDay) }),
  z.object({ action: z.literal("set"), user: snowflake, on: z.boolean() }),
]);

export async function GET(request: Request) {
  const gate = await readSigned(request, null);
  if (gate instanceof Response) return gate;
  return withDatabase("streak reminders", async () => ok({ due: await remindersDue(new Date()) }));
}

export async function POST(request: Request) {
  const gate = await readSigned(request, body);
  if (gate instanceof Response) return gate;
  const b = gate.body;
  return withDatabase("streak reminder", async () => {
    if (b.action === "claim") return ok({ claimed: await claimReminder(b.user, b.day, new Date()) });
    await setReminders(b.user, b.on, new Date());
    return ok({ ok: true });
  });
}
