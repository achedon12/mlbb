"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { newDepths, SCROLL_THRESHOLDS, type ScrollThreshold } from "@/lib/scroll-depth";

/**
 * Each threshold once per page view; nothing until the visitor scrolls, so a
 * page that fits the screen does not count as read. Passive listener, read once
 * per frame.
 */
export function ScrollDepth({ category, name }: { category: string; name: string }) {
  useEffect(() => {
    const reported = new Set<ScrollThreshold>();
    let frame = 0;
    const measure = () => {
      frame = 0;
      const depths = newDepths(
        { scrollTop: window.scrollY, viewport: window.innerHeight, height: document.documentElement.scrollHeight },
        reported,
      );
      for (const depth of depths) {
        reported.add(depth);
        trackEvent(category, `Scroll ${depth}%`, name);
      }
      if (reported.size === SCROLL_THRESHOLDS.length) window.removeEventListener("scroll", onScroll);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [category, name]);

  return null;
}
