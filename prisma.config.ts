import { defineConfig } from "prisma/config";

/** `prisma generate` needs no database, so the address may be missing; `migrate` then fails clearly. */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
