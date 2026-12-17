/** `ESPORTS_LIVE=off` (or `0`, `false`, `no`) turns off both the reads and their use by the pages. */
export function liveEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (!env.DATABASE_URL?.trim()) return false;
  // Pages are generated during the build without a database worth asking.
  if (env.NEXT_PHASE === "phase-production-build") return false;
  return !/^(off|0|false|no)$/i.test(env.ESPORTS_LIVE?.trim() ?? "");
}
