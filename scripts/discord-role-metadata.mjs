/**
 * Registers the Discord Linked Roles fields of the MLBBDex app: what a
 * server admin can put a condition on when creating a linked role.
 *
 *     npm run discord:role-metadata              register (replaces the app's fields)
 *     npm run discord:role-metadata -- --check   print the fields Discord has, change nothing
 *     npm run discord:role-metadata -- --dry-run print what would be sent, no call
 *
 * Reads DISCORD_TOKEN (the bot token) and DISCORD_CLIENT_ID from the
 * environment, or from `.env` through the npm script. The token is only
 * ever sent to Discord, in the Authorization header: never printed, not even
 * in an error. Once, and again after any change to
 * `src/lib/linked-roles/schema.json` (the site reads the same file to build
 * the values it pushes for each player).
 *
 * `PUT /applications/{id}/role-connections/metadata` replaces the whole
 * list: a field left out is deleted, with the conditions on it.
 */
import { readFile } from "node:fs/promises";

const API = "https://discord.com/api/v10";
const args = new Set(process.argv.slice(2));
const schema = JSON.parse(await readFile(new URL("../src/lib/linked-roles/schema.json", import.meta.url), "utf8"));

/** Discord's limits: five fields, keys a-z 0-9 _, names up to 100, descriptions up to 200. */
function check(fields) {
  const problems = [];
  if (!Array.isArray(fields) || fields.length === 0 || fields.length > 5) problems.push("between 1 and 5 fields");
  const keys = new Set();
  for (const f of fields) {
    if (!/^[a-z0-9_]{1,50}$/.test(f.key ?? "")) problems.push(`invalid key: ${f.key}`);
    if (keys.has(f.key)) problems.push(`duplicate key: ${f.key}`);
    keys.add(f.key);
    if (!Number.isInteger(f.type) || f.type < 1 || f.type > 8) problems.push(`${f.key}: invalid type`);
    for (const name of [f.name, ...Object.values(f.name_localizations ?? {})]) if (!name || name.length > 100) problems.push(`${f.key}: name length`);
    for (const d of [f.description, ...Object.values(f.description_localizations ?? {})]) if (!d || d.length > 200) problems.push(`${f.key}: description length`);
  }
  return problems;
}

const problems = check(schema);
if (problems.length) {
  console.error(`schema.json refused:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

if (args.has("--dry-run")) {
  console.log(JSON.stringify(schema, null, 2));
  process.exit(0);
}

const token = process.env.DISCORD_TOKEN?.trim();
const clientId = process.env.DISCORD_CLIENT_ID?.trim();
if (!token || !/^\d{17,20}$/.test(clientId ?? "")) {
  console.error("DISCORD_TOKEN and DISCORD_CLIENT_ID are required (environment or .env).");
  process.exit(1);
}

const url = `${API}/applications/${clientId}/role-connections/metadata`;
const response = await fetch(url, {
  method: args.has("--check") ? "GET" : "PUT",
  headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
  body: args.has("--check") ? undefined : JSON.stringify(schema),
  signal: AbortSignal.timeout(15_000),
}).catch((error) => {
  // The error of a failed fetch never holds the headers: safe to show.
  console.error(`Discord did not answer: ${error.message}`);
  process.exit(1);
});

const body = await response.json().catch(() => null);
if (!response.ok) {
  console.error(`Discord refused (HTTP ${response.status}): ${JSON.stringify(body)}`);
  process.exit(1);
}
const registered = Array.isArray(body) ? body : [];
console.log(`${args.has("--check") ? "Registered" : "Registered now"}: ${registered.length} field(s)`);
for (const f of registered) console.log(`  ${f.key} (type ${f.type}): ${f.name}`);
