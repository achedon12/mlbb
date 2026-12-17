"use client";

import type { ReactNode } from "react";
import { ClickTrack } from "@/components/click-track";
import { CATEGORY } from "./tier-peek";

export function TierTrack({ children }: { children: ReactNode }) {
  return <ClickTrack category={CATEGORY}>{children}</ClickTrack>;
}
