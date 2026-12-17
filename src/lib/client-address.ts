import { isIP } from "node:net";

/**
 * Proxies append to `X-Forwarded-For`, so the trustworthy entry is counted from the right (`TRUSTED_PROXY_HOPS`).
 * `X-Real-IP` is not read: nothing guarantees a proxy overwrote it. Without a usable header: `null`, never a guess.
 */
const DEFAULT_HOPS = 1;

/** Read at runtime: the hosting can change without a rebuild. */
export function trustedProxyHops(): number {
  const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
  if (!raw) return DEFAULT_HOPS;
  const hops = Number(raw);
  return Number.isInteger(hops) && hops >= 0 ? hops : DEFAULT_HOPS;
}

export function clientAddress(headers: Headers, hops = trustedProxyHops()): string | null {
  // No proxy in front: every entry came from the caller.
  if (hops === 0) return null;
  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return null;
  const entries = forwarded.split(",").map((entry) => entry.trim());
  // Fewer entries than proxies: the chain is not the one configured.
  if (entries.length < hops) return null;
  const candidate = entries[entries.length - hops]!;
  return isIP(candidate) ? candidate : null;
}
