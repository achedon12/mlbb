import { LOCALES } from "@/i18n/config";

/**
 * Where a sign-in returns to: the page the visitor left for the login form,
 * passed as `?next=`.
 */
const MAX_LENGTH = 512;
const EXCLUDED = new RegExp(`^/(?:(?:${LOCALES.join("|")})/)?(?:login|api)(?:[/?#]|$)`);

export function safeNext(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LENGTH) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null;
  if (EXCLUDED.test(raw)) return null;
  return raw;
}

/** The login form's address, returning to `path` once signed in when it is a valid target. */
export function loginHref(path: string | null | undefined, query: Record<string, string> = {}): string {
  const params = new URLSearchParams(query);
  const next = safeNext(path);
  if (next) params.set("next", next);
  const search = params.toString();
  return search ? `/login?${search}` : "/login";
}
