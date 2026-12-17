"use client";

import { useEffect, useRef } from "react";
import { trackSiteSearch } from "@/lib/analytics";

/** Typing has stopped this long: the term is the one the visitor meant. */
export const SEARCH_SETTLE_MS = 1500;

/**
 * Sent to Matomo site search once typing stops; 0 results files it under "no
 * result". Each term once per page.
 */
export function useSearchReport(term: string, count: number, category: string) {
  const reported = useRef(new Set<string>());
  useEffect(() => {
    const key = term.trim().toLowerCase();
    if (!key || reported.current.has(key)) return;
    const timer = setTimeout(() => {
      reported.current.add(key);
      trackSiteSearch(key, category, count);
    }, SEARCH_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [term, count, category]);
}
