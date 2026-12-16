"use client";

import type { ReactNode } from "react";
import { ClickTrack } from "@/components/click-track";
import { CATEGORY } from "./tier-peek";

/** Counts the clicks of the tier list page, in the "Tier list" category (see `ClickTrack`). */
export function TierTrack({ children }: { children: ReactNode }) {
  return <ClickTrack category={CATEGORY}>{children}</ClickTrack>;
}
