import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GREETING_DEFAULTS } from "@/lib/bot/greeting-defaults";
import { GREETING_KINDS } from "@/lib/bot/kinds";

/** The dashboard's default texts must be the very ones the bot posts. */
describe("default welcome and goodbye texts", () => {
  it("match the bot's own, in English", () => {
    const bot = JSON.parse(readFileSync(join(process.cwd(), "bot", "src", "i18n", "en.json"), "utf8")) as {
      ui: { greetings: Record<string, string> };
    };
    expect(Object.keys(GREETING_DEFAULTS).sort()).toEqual([...GREETING_KINDS].sort());
    for (const kind of GREETING_KINDS) expect(GREETING_DEFAULTS[kind], kind).toBe(bot.ui.greetings[kind]);
  });
});
