"use client";

import { lazy, type ComponentProps } from "react";
import type * as Statistics from "./hero-statistics";
import type * as Patch from "./hero-patch";

/**
 * Imported lazily so the charts stay out of every hero page's bundle; the tab's
 * server-rendered preview shows meanwhile.
 */
const HeroStatisticsLazy = lazy(() => import("./hero-statistics").then((m) => ({ default: m.HeroStatistics })));
const HeroAdjustmentsLazy = lazy(() => import("./hero-patch").then((m) => ({ default: m.HeroAdjustments })));

export function HeroStatisticsDeferred(props: ComponentProps<typeof Statistics.HeroStatistics>) {
  return <HeroStatisticsLazy {...props} />;
}

export function HeroAdjustmentsDeferred(props: ComponentProps<typeof Patch.HeroAdjustments>) {
  return <HeroAdjustmentsLazy {...props} />;
}
