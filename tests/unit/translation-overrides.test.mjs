import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * The hand translations of the interface (`scripts/translations-messages-overrides.json`)
 * only apply while the French they were written for is still the French of
 * `src/i18n/messages/fr.json`. When a French text changes, or its key goes, the
 * script silently falls back to the machine translation. These checks make
 * that visible in the pull request that changes the French: retranslate the
 * listed keys (and update their `fr`), or remove the ones whose key is gone.
 */
const overrides = JSON.parse(readFileSync("scripts/translations-messages-overrides.json", "utf8"));
const french = {};
(function flatten(node, path) {
  if (typeof node === "string") french[path] = node;
  else for (const [key, value] of Object.entries(node)) flatten(value, path ? `${path}.${key}` : key);
})(JSON.parse(readFileSync("src/i18n/messages/fr.json", "utf8")), "");

/**
 * The simple `{name}` variables and the rich-text tag names of a message.
 * `{ofName}` is the French elision ("d'Aamon"): other languages write `{name}`.
 */
const markers = (text) =>
  [...new Set([...text.matchAll(/\{(\w+)\}|<\/?(\w+)>/g)].map((m) => (m[1] ? `{${m[1]}}` : `<${m[2]}>`)))].sort();

describe.each(Object.keys(overrides))("hand translations (%s)", (locale) => {
  const entries = Object.entries(overrides[locale]);

  it("point at keys that still exist in fr.json", () => {
    expect(entries.filter(([key]) => !(key in french)).map(([key]) => key)).toEqual([]);
  });

  it("were written for the current French", () => {
    expect(entries.filter(([key, o]) => key in french && french[key] !== o.fr).map(([key]) => key)).toEqual([]);
  });

  it("keep the French variables and tags", () => {
    const lost = entries
      .filter(([key, o]) => french[key] === o.fr && markers(o.text).join() !== markers(o.fr.replaceAll("{ofName}", "{name}")).join())
      .map(([key]) => key);
    expect(lost).toEqual([]);
  });
});
