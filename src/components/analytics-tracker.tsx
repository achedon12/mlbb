"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { notFoundTitle, trackEvent, trackPageView, untracked } from "@/lib/analytics";

/**
 * Counts every page view, including client-side navigations Matomo would
 * otherwise miss. The view waits up to `TITLE_WAIT_MS` for Next to write the
 * new `<title>`, which can stream in after the URL changes.
 */
const TITLE_WAIT_MS = 2000;

export function AnalyticsTracker() {
  const pathname = usePathname();
  const previous = useRef<{ url: string; title: string } | null>(null);

  useEffect(() => {
    const before = previous.current;
    // Already counted: React runs the effect twice in development.
    if (before?.url === window.location.href) return;
    const send = () => {
      observer.disconnect();
      clearTimeout(timer);
      // Not counted, nor named as where the next page was reached from.
      if (untracked()) return;
      const url = window.location.href;
      const referrer = before?.url ?? document.referrer;
      const notFound = document.querySelector("[data-not-found]") !== null;
      trackPageView({
        url,
        referrer: before?.url,
        title: notFound ? notFoundTitle(window.location.pathname, referrer) : document.title,
      });
      previous.current = { url, title: document.title };
    };
    // The new title is there once it is set and differs from the last page's.
    const ready = () => document.title !== "" && document.title !== before?.title;
    const observer = new MutationObserver(() => ready() && send());
    const timer = setTimeout(send, TITLE_WAIT_MS);
    if (ready()) {
      send();
    } else {
      observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    }
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) trackEvent("App", "Launch installed");
    const installed = () => trackEvent("App", "Install");
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, []);

  return null;
}
