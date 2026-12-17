/** The API gives one raw number past level 30 (115 = celestial 85). */
export const LEVEL_CAP = 30;

export function celestialLevel(level: number): number | null {
  return level > LEVEL_CAP ? level - LEVEL_CAP : null;
}
