import type { HeroAnalysis } from "@/lib/types";
import { assassins } from "./assassins";
import { fighters } from "./fighters";
import { mages } from "./mages";
import { marksmen } from "./marksmen";
import { supports } from "./supports";
import { tanks } from "./tanks";

/**
 * Hand-written analyses only (commentary, skills, counters, builds); the rest comes from the wiki sync.
 * Written in French: `npm run translate` derives the other languages.
 */
export const analyses: HeroAnalysis[] = [
  ...tanks,
  ...fighters,
  ...assassins,
  ...mages,
  ...marksmen,
  ...supports,
];
