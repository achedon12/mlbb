import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * AES-256-GCM with one HKDF key per purpose, so a value sealed for one never opens as another. Each carries its
 * own expiry.
 */

export type Purpose = "session" | "oauth" | "gameToken" | "roleConnection" | "webhook";

const keyOf = (secret: string, purpose: Purpose) =>
  Buffer.from(hkdfSync("sha256", secret, "mlbbdex-bot", `cookie:${purpose}`, 32));

export function seal(secret: string, purpose: Purpose, value: object, ttlS: number, now = Date.now()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyOf(secret, purpose), iv);
  const plain = Buffer.from(JSON.stringify({ v: value, exp: Math.floor(now / 1000) + ttlS }));
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

/** Null when tampered, sealed for another purpose, expired or malformed. */
export function unseal(secret: string, purpose: Purpose, sealed: string | undefined | null, now = Date.now()): unknown {
  if (!sealed || sealed.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(sealed)) return null;
  const raw = Buffer.from(sealed, "base64url");
  if (raw.length < 12 + 16 + 1) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", keyOf(secret, purpose), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const plain = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(plain) as { v?: unknown; exp?: unknown };
    if (typeof parsed.exp !== "number" || parsed.exp < Math.floor(now / 1000)) return null;
    return parsed.v ?? null;
  } catch {
    return null;
  }
}
