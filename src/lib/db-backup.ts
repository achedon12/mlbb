import { spawn } from "node:child_process";
import { open, readdir, readFile, rename, rm, stat, unlink, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { log, logError } from "@/lib/log";

/**
 * Daily `pg_dump` of the database into `BACKUP_DIR`, three kept. Atomic (`.partial` then rename), one run at a
 * time (flag + exclusive lock file), and no secret in arguments (`ps` shows them): PG* env vars only.
 */

export const KEEP = 3;
/** The quietest hour of the site's traffic. */
export const SCHEDULE = "30 3 * * *";
export const TIMEZONE = "Etc/UTC";
const DUMP_TIMEOUT_MS = 10 * 60_000;
const CATCH_UP_AFTER_MS = 26 * 3600_000;
/** The migrations and the first requests go first. */
const CATCH_UP_DELAY_MS = 2 * 60_000;

const NAME = /^mlbbdex-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.dump$/;
const LOCK = ".backup.lock";
const STATUS = "status.json";

export const backupDir = () => process.env.BACKUP_DIR?.trim() || "backups";

/** UTC, so names sort by date. */
export function backupName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `mlbbdex-${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}` +
    `-${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}.dump`
  );
}

export function backupDate(name: string): Date | null {
  const m = NAME.exec(name);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, mi, s));
}

/** Prisma's own parameters (`schema`, `connection_limit`…) are not pg_dump's: dropped. */
export function pgEnv(databaseUrl: string): Record<string, string> {
  const url = new URL(databaseUrl);
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") throw new Error("DATABASE_URL is not a postgresql:// URL");
  const env: Record<string, string> = {
    PGHOST: url.searchParams.get("host") ?? decodeURIComponent(url.hostname),
    PGPORT: url.port || "5432",
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
  };
  const sslmode = url.searchParams.get("sslmode");
  if (sslmode) env.PGSSLMODE = sslmode;
  return Object.fromEntries(Object.entries(env).filter(([, v]) => v));
}

export interface BackupFile {
  name: string;
  size: number;
  createdAt: string;
}

export async function listBackups(dir = backupDir()): Promise<BackupFile[]> {
  const names = await readdir(/*turbopackIgnore: true*/ dir).catch(() => [] as string[]);
  const files = await Promise.all(
    names.map(async (name) => {
      const date = backupDate(name);
      if (!date) return null;
      const info = await stat(join(/*turbopackIgnore: true*/ dir, name)).catch(() => null);
      return info?.isFile() ? { name, size: info.size, createdAt: date.toISOString() } : null;
    }),
  );
  return files.filter((f): f is BackupFile => f !== null).sort((a, b) => b.name.localeCompare(a.name));
}

export async function rotate(dir = backupDir(), keep = KEEP, inProgress?: string): Promise<string[]> {
  const removed: string[] = [];
  for (const old of (await listBackups(dir)).slice(keep)) {
    await unlink(join(/*turbopackIgnore: true*/ dir, old.name)).then(() => removed.push(old.name), () => undefined);
  }
  for (const name of await readdir(/*turbopackIgnore: true*/ dir).catch(() => [] as string[])) {
    if (name.endsWith(".partial") && name !== inProgress) {
      await unlink(join(/*turbopackIgnore: true*/ dir, name)).then(() => removed.push(name), () => undefined);
    }
  }
  return removed;
}

export interface BackupStatus {
  ok: boolean;
  at: string;
  durationMs: number;
  file?: string;
  size?: number;
  error?: string;
  trigger: "schedule" | "startup" | "admin";
}

export async function readStatus(dir = backupDir()): Promise<BackupStatus | null> {
  try {
    return JSON.parse(await readFile(join(/*turbopackIgnore: true*/ dir, STATUS), "utf8")) as BackupStatus;
  } catch {
    return null;
  }
}

async function writeAtomic(path: string, content: string): Promise<void> {
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, content, "utf8");
  await rename(tmp, path);
}

export type Dumper = (file: string, env: Record<string, string>) => Promise<void>;

export const pgDump: Dumper = (file, pg) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      "pg_dump",
      ["--format=custom", "--compress=6", "--no-owner", "--no-privileges", `--file=${file}`],
      // Nothing of the site's environment but the path: no bot secret reaches the child.
      {
        env: { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: "/tmp", ...pg } as unknown as NodeJS.ProcessEnv,
        stdio: ["ignore", "ignore", "pipe"],
        timeout: DUMP_TIMEOUT_MS,
      },
    );
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 2000) stderr += chunk.toString("utf8");
    });
    child.on("error", (error: NodeJS.ErrnoException) =>
      reject(new Error(error.code === "ENOENT" ? "pg_dump is not installed" : error.message)),
    );
    child.on("close", (code, signal) => {
      if (code === 0) return resolve();
      const reason = signal ? `pg_dump stopped (${signal})` : `pg_dump exited with ${code}`;
      // pg_dump's messages never contain the password.
      reject(new Error(`${reason}: ${stderr.trim().split("\n").slice(-2).join(" ").slice(0, 240)}`));
    });
  });

let running = false;

async function lock(dir: string, now: Date): Promise<boolean> {
  const path = join(/*turbopackIgnore: true*/ dir, LOCK);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const handle = await open(path, "wx");
      await handle.writeFile(JSON.stringify({ pid: process.pid, at: now.toISOString() }));
      await handle.close();
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const info = await stat(path).catch(() => null);
      // A lock past the dump's own timeout was left by a crashed run.
      if (info && now.getTime() - info.mtimeMs > DUMP_TIMEOUT_MS + 60_000) await rm(path, { force: true });
      else return false;
    }
  }
  return false;
}

export type BackupResult = { ok: true; file: BackupFile; removed: string[] } | { ok: false; error: string };

export async function runBackup({
  trigger,
  dir = backupDir(),
  databaseUrl = process.env.DATABASE_URL,
  dump = pgDump,
  now = () => new Date(),
}: {
  trigger: BackupStatus["trigger"];
  dir?: string;
  databaseUrl?: string;
  dump?: Dumper;
  now?: () => Date;
}): Promise<BackupResult> {
  if (running) return { ok: false, error: "already_running" };
  running = true;
  const started = now();
  let locked = false;
  const name = backupName(started);
  const partial = join(/*turbopackIgnore: true*/ dir, `.${name}.partial`);
  const finish = async (status: Omit<BackupStatus, "at" | "durationMs" | "trigger">) => {
    await writeAtomic(join(/*turbopackIgnore: true*/ dir, STATUS), JSON.stringify({ ...status, trigger, at: started.toISOString(), durationMs: now().getTime() - started.getTime() }))
      .catch(() => undefined);
  };
  try {
    if (!databaseUrl?.trim()) throw new Error("DATABASE_URL is not set");
    const env = pgEnv(databaseUrl);
    await mkdir(dir, { recursive: true });
    locked = await lock(dir, started);
    if (!locked) return { ok: false, error: "already_running" };
    await dump(partial, env);
    const size = (await stat(partial)).size;
    if (size === 0) throw new Error("pg_dump wrote an empty file");
    await rename(partial, join(/*turbopackIgnore: true*/ dir, name));
    const removed = await rotate(dir, KEEP);
    const file = { name, size, createdAt: started.toISOString() };
    await finish({ ok: true, file: name, size });
    await log("info", "database backup written", { file: name, size, removed, trigger });
    return { ok: true, file, removed };
  } catch (error) {
    await rm(partial, { force: true });
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 300);
    await finish({ ok: false, error: message });
    await logError("database backup failed", error, { trigger });
    return { ok: false, error: message };
  } finally {
    if (locked) await rm(join(/*turbopackIgnore: true*/ dir, LOCK), { force: true });
    running = false;
  }
}

export function needsCatchUp(latest: BackupFile | undefined, now: Date): boolean {
  return !latest || now.getTime() - Date.parse(latest.createdAt) > CATCH_UP_AFTER_MS;
}

type Schedule = (expression: string, task: () => Promise<unknown>, options: { timezone: string; name: string; noOverlap: boolean }) => unknown;

export async function startBackups({
  schedule,
  dir = backupDir(),
  now = () => new Date(),
  run = runBackup,
}: {
  schedule?: Schedule;
  dir?: string;
  now?: () => Date;
  run?: typeof runBackup;
} = {}): Promise<void> {
  const register: Schedule = schedule ?? ((await import("node-cron")).schedule as unknown as Schedule);
  register(SCHEDULE, () => run({ trigger: "schedule", dir }), { timezone: TIMEZONE, name: "database-backup", noOverlap: true });
  const [latest] = await listBackups(dir);
  if (needsCatchUp(latest, now())) {
    setTimeout(() => void run({ trigger: "startup", dir }), CATCH_UP_DELAY_MS).unref();
  }
  await log("info", "database backups scheduled", { schedule: SCHEDULE, timezone: TIMEZONE, keep: KEEP });
}
