import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMMANDS, SUPPORT_COMMANDS } from "../src/commands/index.js";
import { HELP_ORDER } from "../src/commands/help.js";
import { formatNumber, formatPercent, hasText, leafKeys, MESSAGES, t } from "../src/i18n/index.js";

/**
 * The bot speaks English only: every command, option, choice and reply comes
 * from `src/i18n/en.json`, with no localizations sent to Discord.
 */

// Discord's rule for command and option names: lower case, 1 to 32 characters.
const NAME = /^[-_a-z0-9]{1,32}$/;

type Json = Record<string, unknown>;
type Option = Json & { name: string; description: string; options?: Option[]; choices?: { name: string; value: unknown }[] };

const built = [...COMMANDS, ...SUPPORT_COMMANDS].map((c) => c.data() as unknown as Option);

function walkOptions(options: Option[] | undefined, visit: (o: Option, path: string) => void, path: string): void {
  for (const o of options ?? []) {
    visit(o, `${path} ${o.name}`);
    walkOptions(o.options, visit, `${path} ${o.name}`);
  }
}

describe("English texts", () => {
  it("has no empty text", () => {
    for (const key of leafKeys(MESSAGES)) expect(t(key).trim(), key).not.toBe("");
  });

  it("fills placeholders, and shows the key when a text is missing", () => {
    expect(t("ui.build.title", { hero: "Layla" })).toBe("Layla: builds");
    expect(t("does.not.exist")).toBe("does.not.exist");
  });

  it("formats numbers, rates and dates in English", () => {
    expect(formatNumber(1234.5, 1)).toBe("1,234.5");
    expect(formatPercent(52.3)).toBe("52.3%");
    expect(formatPercent(null)).toBe("—");
  });

  it("knows every literal key the code asks for", () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (path.endsWith(".ts")) files.push(path);
      }
    };
    walk(join(import.meta.dirname, "../src"));
    const missing: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const m of source.matchAll(/\bt\(\s*"((?:commands|choices|ui|labels|community|events)\.[A-Za-z0-9_.]+)"/g)) {
        if (!hasText(m[1]!)) missing.push(`${file}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("commands", () => {
  it("every command has an entry in en.json and a /help line", () => {
    const keys = Object.keys(MESSAGES.commands as object);
    for (const c of [...COMMANDS, ...SUPPORT_COMMANDS]) expect(keys).toContain(c.key);
    for (const key of keys) expect([...COMMANDS, ...SUPPORT_COMMANDS].map((c) => c.key)).toContain(key);
    for (const c of COMMANDS) if (c.key !== "help") expect(HELP_ORDER).toContain(c.key);
  });

  it("every command, option and choice has an English name and description within Discord's limits", () => {
    for (const cmd of built) {
      expect(cmd.name).toMatch(NAME);
      expect(cmd.description.length, cmd.name).toBeGreaterThan(0);
      expect(cmd.description.length, cmd.name).toBeLessThanOrEqual(100);
      walkOptions(
        cmd.options,
        (o, path) => {
          expect(o.name, path).toMatch(NAME);
          expect(o.description.length, path).toBeGreaterThan(0);
          expect(o.description.length, path).toBeLessThanOrEqual(100);
          for (const choice of o.choices ?? []) {
            expect(choice.name.length, `${path}=${String(choice.value)}`).toBeGreaterThan(0);
            expect(choice.name.length, `${path}=${String(choice.value)}`).toBeLessThanOrEqual(100);
          }
        },
        cmd.name,
      );
    }
  });

  it("sends no localizations to Discord", () => {
    for (const cmd of built) expect(JSON.stringify(cmd), cmd.name).not.toMatch(/_localizations"\s*:\s*\{\s*"/);
  });

  it("uses the English names: /predictions, not /pronostics", () => {
    const names = built.map((c) => c.name);
    expect(names).toContain("predictions");
    expect(names).toContain("community");
    expect(names).toContain("leaderboard");
    expect(names).not.toContain("pronostics");
  });

  it("names are unique and within Discord's per-command size", () => {
    expect(new Set(built.map((c) => c.name)).size).toBe(built.length);
    for (const cmd of built) {
      let total = 0;
      const walk = (x: unknown): void => {
        if (Array.isArray(x)) return x.forEach(walk);
        if (x && typeof x === "object") {
          for (const [k, v] of Object.entries(x)) {
            if (["name", "description", "value"].includes(k) && typeof v === "string") total += v.length;
            else walk(v);
          }
        }
      };
      walk(cmd);
      expect(total, cmd.name).toBeLessThan(8000);
    }
  });
});
