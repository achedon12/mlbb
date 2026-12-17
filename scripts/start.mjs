/**
 * Starts the production build locally: the standalone server expects static assets next to it, which
 * the Dockerfile arranges in production and this script reproduces.
 */
import { access, cp, readFile } from "node:fs/promises";
import { spawn, spawnSync } from "node:child_process";

const ROOT = ".next/standalone";

try {
  await access(`${ROOT}/server.js`);
} catch {
  console.error("Build not found. Run `npm run build` first.");
  process.exit(1);
}

await cp(".next/static", `${ROOT}/.next/static`, { recursive: true });
await cp("public", `${ROOT}/public`, { recursive: true }).catch(() => {});

/** The standalone server runs from `.next/standalone/` and does not find the root `.env.local`. */
async function environmentLocal() {
  const variables = {};
  try {
    const content = await readFile(".env.local", "utf8");
    for (const row of content.split("\n")) {
      const found = row.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
      if (!found) continue;
      // Values may be wrapped in quotes.
      variables[found[1]] = found[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // No file: let the shell environment decide.
  }
  return variables;
}

const local = await environmentLocal();
const environment = { ...local, ...process.env };

// Discord bot database: the pending migrations first, as the container does
// (scripts/container-start.mjs). Without DATABASE_URL, nothing to do.
if (environment.DATABASE_URL?.trim()) {
  const migration = spawnSync("node", ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    stdio: "inherit",
    env: environment,
  });
  if (migration.status !== 0) console.error("Migrations not applied: the bot features will fail.");
}

spawn("node", ["server.js"], {
  cwd: ROOT,
  stdio: "inherit",
  // The shell wins over the file: values can be overridden one-off.
  env: { ...environment, PORT: process.env.PORT ?? "3001", HOSTNAME: "127.0.0.1" },
}).on("exit", (code) => process.exit(code ?? 0));
