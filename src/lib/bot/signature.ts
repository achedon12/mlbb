import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC-SHA256 of `${timestamp}.${METHOD}.${path}.${body}`, binding the signature to one request. The receiver
 * refuses timestamps over five minutes away, compares in constant time and rejects replays.
 */

export const HEADER_TIMESTAMP = "x-mlbbdex-timestamp";
export const HEADER_SIGNATURE = "x-mlbbdex-signature";
export const MAX_SKEW_S = 300;
/** `openssl rand -hex 32` gives 64 characters. */
export const MIN_SECRET = 32;

export function sign(secret: string, timestamp: number, method: string, path: string, body: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${method.toUpperCase()}.${path}.${body}`).digest("hex");
}

export function signedHeaders(secret: string, method: string, path: string, body: string, now = Date.now()): Record<string, string> {
  const timestamp = Math.floor(now / 1000);
  return {
    [HEADER_TIMESTAMP]: String(timestamp),
    [HEADER_SIGNATURE]: sign(secret, timestamp, method, path, body),
  };
}

export type Verdict = { ok: true } | { ok: false; reason: "no-secret" | "missing" | "skew" | "signature" | "replay" };

/** Bounded: past the cap the oldest go first, which only matters under a flood the rate limits already cut. */
export class ReplayGuard {
  private seen = new Map<string, number>();
  constructor(private readonly max = 10_000) {}

  accept(signature: string, nowS: number): boolean {
    for (const [key, until] of this.seen) {
      if (until >= nowS && this.seen.size < this.max) break;
      this.seen.delete(key);
    }
    if (this.seen.has(signature)) return false;
    this.seen.set(signature, nowS + 2 * MAX_SKEW_S);
    return true;
  }

  /** Its request failed before doing anything, and the sender will retry it. */
  forget(signature: string): void {
    this.seen.delete(signature);
  }
}

export function verify(
  o: {
    secret: string | null | undefined;
    method: string;
    path: string;
    body: string;
    timestamp: string | null;
    signature: string | null;
    now?: number;
    guard?: ReplayGuard;
  },
): Verdict {
  if (!o.secret || o.secret.length < MIN_SECRET) return { ok: false, reason: "no-secret" };
  if (!o.timestamp || !o.signature) return { ok: false, reason: "missing" };
  if (!/^\d{1,12}$/.test(o.timestamp) || !/^[0-9a-f]{64}$/.test(o.signature)) return { ok: false, reason: "signature" };
  const nowS = Math.floor((o.now ?? Date.now()) / 1000);
  const timestamp = Number(o.timestamp);
  if (Math.abs(nowS - timestamp) > MAX_SKEW_S) return { ok: false, reason: "skew" };
  const expected = Buffer.from(sign(o.secret, timestamp, o.method, o.path, o.body), "hex");
  const given = Buffer.from(o.signature, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: "signature" };
  if (o.guard && !o.guard.accept(o.signature, nowS)) return { ok: false, reason: "replay" };
  return { ok: true };
}

/** Pathname and query string, as the request line carries them. */
export function signedPath(url: string | URL): string {
  const u = typeof url === "string" ? new URL(url) : url;
  return `${u.pathname}${u.search}`;
}
