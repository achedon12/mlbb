import { db, databaseConfigured } from "@/lib/db";

/** The only database read of a public page: cached ten minutes, null (figure hidden) when it cannot be read. */
const TTL_MS = 10 * 60_000;
let cached: { at: number; value: number | null } | null = null;

export async function liveServerCount(): Promise<number | null> {
  if (!databaseConfigured()) return null;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  let value: number | null = null;
  try {
    value = await db().guild.count({ where: { leftAt: null } });
  } catch {
    value = cached?.value ?? null;
  }
  cached = { at: Date.now(), value };
  return value;
}
