/**
 * The wiki stopped documenting the Advance Server in June 2024: the menu stops pointing to a stale page. The date
 * comes from the build (`ADVANCE_LATEST`): the menu is drawn in the browser and the data file weighs megabytes.
 */
export const ADVANCE_FRESH_DAYS = 120;

export function advanceDocumented(now = Date.now(), latest = process.env.ADVANCE_LATEST ?? ""): boolean {
  const at = Date.parse(latest);
  return Number.isFinite(at) && now - at <= ADVANCE_FRESH_DAYS * 86_400_000;
}
