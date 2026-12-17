/**
 * Calls go through Matomo's `_paq` queue, replayed once the lazy tracker loads. Without `NEXT_PUBLIC_MATOMO_URL`
 * nothing is queued. Events: category = feature, action = what was done, name = subject. Never personal data.
 */
export type Command = [string, ...unknown[]];

declare global {
  interface Window {
    _paq?: Command[];
  }
}

export const analyticsEnabled = Boolean(process.env.NEXT_PUBLIC_MATOMO_URL && process.env.NEXT_PUBLIC_MATOMO_SITE_ID);

function push(...commands: Command[]) {
  if (!analyticsEnabled || typeof window === "undefined" || commands.length === 0) return;
  const queue = (window._paq ??= []);
  queue.push(...commands);
}

export const untracked = () => typeof document !== "undefined" && document.querySelector("[data-untracked]") !== null;

export const pushCommands = push;

/** The App Router changes page without reloading: Matomo only sees the first load. */
export function trackPageView({ url, referrer, title }: { url: string; referrer?: string; title: string }) {
  if (untracked()) return;
  push(
    ...(referrer ? [["setReferrerUrl", referrer] as Command] : []),
    ["setCustomUrl", url],
    ["setDocumentTitle", title],
    ["trackPageView"],
  );
}

/** Matomo's convention: a title starting with "404/" files it as a missing page. */
export function notFoundTitle(url: string, referrer: string): string {
  return `404/URL = ${encodeURIComponent(url)}/From = ${encodeURIComponent(referrer)}`;
}

export function trackEvent(category: string, action: string, name?: string, value?: number) {
  if (untracked()) return;
  const command: Command = ["trackEvent", category, action];
  if (name !== undefined || value !== undefined) command.push(name ?? "");
  if (value !== undefined) command.push(value);
  push(command);
}

/** `count` 0 lists it under "no result". */
export function trackSiteSearch(keyword: string, category: string | false, count: number) {
  const term = keyword.trim().toLowerCase();
  if (term) push(["trackSiteSearch", term, category, count]);
}

export type ShareMethod = "native" | "clipboard" | "image";

export function trackShare(tool: string, method: ShareMethod) {
  trackEvent("Share", tool, method);
}
