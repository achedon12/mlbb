/**
 * Container entry point. With `DATABASE_URL` set, runs `prisma migrate deploy` first (retried ~30 s; on
 * failure the site still starts and only bot features fail). The server is then loaded in this process
 * so it stays PID 1 and receives SIGTERM.
 */
import { spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const ATTEMPTS = 6;
const PAUSE_MS = 5_000;

function migrate() {
  const result = spawnSync("node", ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    cwd: "migrate",
    stdio: "inherit",
    env: {
      ...process.env,
      HOME: "/tmp",
      XDG_CACHE_HOME: "/tmp",
      CHECKPOINT_DISABLE: "1",
      PRISMA_HIDE_UPDATE_MESSAGE: "1",
    },
  });
  return result.status === 0;
}

if (process.env.DATABASE_URL?.trim()) {
  let done = false;
  for (let attempt = 1; attempt <= ATTEMPTS && !done; attempt += 1) {
    done = migrate();
    if (!done && attempt < ATTEMPTS) await wait(PAUSE_MS);
  }
  if (!done) {
    console.error(
      JSON.stringify({
        t: new Date().toISOString(),
        level: "error",
        message: "database migrations not applied: the bot features stay unavailable until the next start",
      }),
    );
  }
}

await import("./server.js");
