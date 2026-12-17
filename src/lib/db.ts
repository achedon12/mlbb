import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Created on first use, never at import, so a site without `DATABASE_URL` still builds; kept on `globalThis` for
 * hot reload.
 */
const globalForDb = globalThis as unknown as { mlbbdexDb?: PrismaClient };

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function db(): PrismaClient {
  if (globalForDb.mlbbdexDb) return globalForDb.mlbbdexDb;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is not set");
  // A small pool; a five-second connection wait (pg's default is forever) turns saturation into a 503, not a
  // hung request.
  const adapter = new PrismaPg({ connectionString: url, max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000 });
  const client = new PrismaClient({ adapter });
  globalForDb.mlbbdexDb = client;
  return client;
}
