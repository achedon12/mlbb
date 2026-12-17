/** The game's own order: nothing computes without a hero, and the spell changes no statistic, so it comes last. */
export const BUILD_STEPS = ["hero", "items", "emblem", "spell"] as const;
export type BuildStep = (typeof BUILD_STEPS)[number];

/** The ends hold. */
export function stepBy(step: BuildStep, move: -1 | 1): BuildStep {
  const index = BUILD_STEPS.indexOf(step);
  return BUILD_STEPS[Math.min(BUILD_STEPS.length - 1, Math.max(0, index + move))];
}

export const isFirstStep = (step: BuildStep): boolean => step === BUILD_STEPS[0];
export const isLastStep = (step: BuildStep): boolean => step === BUILD_STEPS[BUILD_STEPS.length - 1];
