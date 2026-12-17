import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Vote webhooks verified as each list documents it (top.gg v1 HMAC, top.gg v0 and discordbotlist.com shared
 * secret), in constant time.
 */

export const TOPGG_SIGNATURE_HEADER = "x-topgg-signature";
export const TOPGG_MAX_AGE_S = 300;
/** Shorter is treated as unset: the route does not exist. */
export const MIN_WEBHOOK_SECRET = 16;

const digest = (v: string) => createHash("sha256").update(v).digest();

/** Both sides are hashed first, so the time does not depend on the lengths. */
export function sameValue(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

/** top.gg v0 and discordbotlist.com send the secret itself. */
export function authorizationMatches(header: string | null, secret: string): boolean {
  if (!header || secret.length < MIN_WEBHOOK_SECRET) return false;
  return sameValue(header, secret);
}

export function parseTopggSignature(header: string): { timestamp: number; signatures: string[] } | null {
  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [key, value, extra] = part.trim().split("=");
    if (extra !== undefined || !key || !value) return null;
    if (key === "t") {
      if (!/^\d{1,12}$/.test(value) || timestamp !== null) return null;
      timestamp = Number(value);
    } else if (key === "v1") {
      if (!/^[0-9a-f]{64}$/i.test(value)) return null;
      signatures.push(value.toLowerCase());
    }
  }
  return timestamp === null || !signatures.length ? null : { timestamp, signatures };
}

export type SignatureVerdict = { ok: true; signature: string } | { ok: false };

export function verifyTopggSignature(header: string | null, rawBody: string, secret: string, now = Date.now()): SignatureVerdict {
  if (!header || secret.length < MIN_WEBHOOK_SECRET) return { ok: false };
  const parsed = parseTopggSignature(header);
  if (!parsed) return { ok: false };
  if (Math.abs(Math.floor(now / 1000) - parsed.timestamp) > TOPGG_MAX_AGE_S) return { ok: false };
  const expected = createHmac("sha256", secret).update(`${parsed.timestamp}.${rawBody}`).digest();
  // Every candidate is compared, so the time taken does not depend on which matched.
  let match: string | null = null;
  for (const candidate of parsed.signatures) {
    if (timingSafeEqual(Buffer.from(candidate, "hex"), expected)) match = candidate;
  }
  return match ? { ok: true, signature: `${parsed.timestamp}:${match}` } : { ok: false };
}

const snowflake = z.string().regex(/^\d{17,20}$/);

/** Null for a test event (acknowledged, not counted). */
export const topggVote = z.union([
  z
    .object({
      type: z.enum(["vote.create", "webhook.test"]),
      data: z.object({ user: z.object({ platform_id: snowflake }) }),
    })
    .transform((v) => (v.type === "webhook.test" ? null : v.data.user.platform_id)),
  z.object({ user: snowflake, type: z.string().max(16) }).transform((v) => (v.type === "test" ? null : v.user)),
]);

export const dblVote = z.object({ id: snowflake }).transform((v): string | null => v.id);
