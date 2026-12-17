"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

/**
 * One delegated listener for a block: links carry `data-track` and
 * `data-track-name`, so inner blocks stay server components. `display:
 * contents` adds no box.
 */
export function ClickTrack({ category, children }: { category: string; children: ReactNode }) {
  return (
    <div
      className="contents"
      onClick={(e) => {
        const link = (e.target as Element).closest?.("[data-track]");
        if (!link || !e.currentTarget.contains(link)) return;
        trackEvent(category, link.getAttribute("data-track")!, link.getAttribute("data-track-name") ?? undefined);
      }}
    >
      {children}
    </div>
  );
}
