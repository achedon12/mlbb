import { log } from "@/lib/log";
import { isSnowflake } from "./public";
import { MIN_SECRET } from "./signature";

/** Never `NEXT_PUBLIC_*`. All or nothing: a bad value turns the whole bot side off (404s) rather than half working. */
export interface BotConfig {
  apiSecret: string;
  sessionSecret: string;
  internalUrl: string;
  clientId: string;
  clientSecret: string;
  superAdmins: Set<string>;
}

export { MIN_SECRET } from "./signature";

export function parseAdminIds(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(isSnowflake),
  );
}

export function readBotConfig(env: Record<string, string | undefined>): BotConfig | "absent" | "invalid" {
  const value = (name: string) => env[name]?.trim() ?? "";
  const names = ["DATABASE_URL", "BOT_API_SECRET", "BOT_SESSION_SECRET", "BOT_INTERNAL_URL", "DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET"];
  if (names.every((n) => !value(n))) return "absent";
  let internalUrl = "";
  try {
    const url = new URL(value("BOT_INTERNAL_URL"));
    if (url.protocol === "http:" || url.protocol === "https:") internalUrl = url.origin;
  } catch {
    // Left empty: invalid below.
  }
  const config: BotConfig = {
    apiSecret: value("BOT_API_SECRET"),
    sessionSecret: value("BOT_SESSION_SECRET"),
    internalUrl,
    clientId: value("DISCORD_CLIENT_ID"),
    clientSecret: value("DISCORD_CLIENT_SECRET"),
    superAdmins: parseAdminIds(env.BOT_SUPER_ADMIN_IDS),
  };
  const valid =
    Boolean(value("DATABASE_URL")) &&
    config.apiSecret.length >= MIN_SECRET &&
    config.sessionSecret.length >= MIN_SECRET &&
    config.apiSecret !== config.sessionSecret &&
    Boolean(internalUrl) &&
    isSnowflake(config.clientId) &&
    config.clientSecret.length >= 16;
  return valid ? config : "invalid";
}

let warned = false;

export function botConfig(): BotConfig | null {
  const config = readBotConfig(process.env);
  if (config === "absent") return null;
  if (config === "invalid") {
    if (!warned) {
      warned = true;
      void log("warning", "discord bot: configuration incomplete or malformed, bot features disabled");
    }
    return null;
  }
  return config;
}

export function isSuperAdmin(config: Pick<BotConfig, "superAdmins"> | null, userId: string | null | undefined): boolean {
  return Boolean(config && userId && isSnowflake(userId) && config.superAdmins.has(userId));
}
