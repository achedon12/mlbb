"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";

/**
 * Counts the clicks of a block in one listener: a link carrying `data-track`
 * (the action, "Hero opened", "Also see"…) and `data-track-name` (its
 * subject, a hero slug, a tool) files an event in `category`. The blocks
 * inside stay server components: only two attributes travel per link, not a
 * client component each.
 *
 * `display: contents`: the wrapper adds no box to the layout.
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
