/**
 * Proper names hidden from the translation service behind numbered markers (Chip came back as "Puce").
 * Apart from `translate-data.mjs` (which runs on load) for tests.
 */

export const MARK = String.fromCharCode(0xe000);

/** "Bang Bang" alone is an ordinary sound: only protected as part of the name. */
export const GAME_NAME = String.raw`Mobile Legends(?:\s*:\s*Bang Bang|\s+Bang Bang)?|MLBB`;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole words, longest first, optionally with the game's name. */
export function namesPattern(names, { game = true } = {}) {
  const literal = [...new Set(names)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escape);
  const parts = [...(game ? [GAME_NAME] : []), ...literal];
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${parts.join("|")})(?![\\p{L}\\p{N}])`, "gu");
}

/** `restore` returns null when a marker did not come back (the text is then resent as is). */
export function shieldWith(pattern) {
  const marker = () => new RegExp(`${MARK}\\s*(\\d+)\\s*${MARK}`, "g");
  return (text) => {
    // A text may already carry markers (the tags of an HTML block): the
    // names are numbered after them, and only theirs are put back.
    const base = Math.max(-1, ...[...String(text).matchAll(marker())].map((m) => Number(m[1]))) + 1;
    const names = [];
    const shielded = String(text).replace(pattern, (m) => `${MARK}${base + names.push(m) - 1}${MARK}`);
    return {
      text: shielded,
      restore(output) {
        const found = new Set();
        const back = output.replace(marker(), (whole, n) => {
          const i = Number(n) - base;
          if (i < 0) return whole;
          found.add(i);
          return names[i] ?? "";
        });
        return found.size === names.length ? back : null;
      },
    };
  };
}

/** Drops cached translations that lost a protected name so they are redone shielded; returns the keys. */
export function forgetLost(cache, texts, sl, tl, pattern) {
  const dropped = [];
  for (const text of new Set(texts.map((x) => String(x).trim()))) {
    const key = `${sl}|${tl}|${text}`;
    const out = cache[key];
    if (typeof out !== "string") continue;
    const names = text.match(pattern) ?? [];
    if (names.some((n) => !out.includes(n))) {
      delete cache[key];
      dropped.push(key);
    }
  }
  return dropped;
}

// ── List labels ────────────────────────────────────────────────────

/**
 * List labels ("a. Rare Skins", "VII. Bug Fixes") the service read as words ("un.", "gramo.", "Дж.").
 * One letter or up to four Roman numerals and a full stop, after only markers or spaces.
 */
const LEAD = `(?:${MARK}\\d+${MARK}|\\s)*`;
const LABEL = String.raw`(?:[A-Za-z]|[IVX]{2,4})\.(?=\s)`;
const LABEL_RE = new RegExp(`(?<=^${LEAD})${LABEL}`, "u");
const OUTPUT_LABEL_RE = new RegExp(`^(${LEAD})([^\\s.${MARK}]{1,5}\\.)(?=\\s)`, "u");

/** The list label a text starts with ("a.", "VII."), or null. */
export const listLabel = (text) => String(text ?? "").match(LABEL_RE)?.[0] ?? null;

/** Whether `output` starts with `label` and a space, past its leading markers. */
const startsWithLabel = (output, label) => new RegExp(`^${LEAD}${label.replace(".", "\\.")}(?=\\s)`, "u").test(output);

/** A shield for the list label: hidden behind a marker, it comes back as written. */
export const shieldLabels = shieldWith(new RegExp(LABEL_RE.source, "gu"));

/** Each shield numbers its markers after the previous ones; the last applied is undone first. */
export function combineShields(...shields) {
  return (text) => {
    const steps = [];
    let current = String(text);
    for (const shield of shields) {
      const step = shield(current);
      steps.push(step);
      current = step.text;
    }
    return {
      text: current,
      restore(output) {
        let back = output;
        for (const step of [...steps].reverse()) {
          if (back === null) return null;
          back = step.restore(back);
        }
        return back;
      },
    };
  };
}

/** Puts the label back when the translation starts with a word in its place ("un. Peaux rares"). */
export function restoreListLabel(output, source) {
  if (typeof output !== "string") return output;
  const label = listLabel(source);
  if (!label || startsWithLabel(output, label)) return output;
  return output.replace(OUTPUT_LABEL_RE, (_, lead) => `${lead}${label}`);
}

/**
 * Drops translations that lost the label beyond what `restoreListLabel` fixes, so they are redone
 * shielded. Returns the keys dropped.
 */
export function forgetLostLabels(cache, texts, sl, tl) {
  const dropped = [];
  for (const text of new Set(texts.map((x) => String(x).trim()))) {
    const label = listLabel(text);
    if (!label) continue;
    const key = `${sl}|${tl}|${text}`;
    const out = cache[key];
    if (typeof out === "string" && !startsWithLabel(restoreListLabel(out, text), label)) {
      delete cache[key];
      dropped.push(key);
    }
  }
  return dropped;
}
