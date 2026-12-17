/**
 * Game names kept as the game writes them in translated data: item effect names and Arcade sub-modes,
 * which the service translated inconsistently. Applied on output.
 */

// ── Item effects ───────────────────────────────────────────────────

/** "Deter: When hit…": one to five capitalised words, then ": ". */
const SOURCE_LABEL =
  /(?:^|(?<=[.!?)]\s+))([A-Z][\w'’&-]*(?:\s+(?:of|the|[A-Z][\w'’&-]*)){0,4}):\s/gu;

/** Same shape but not names; counted to pair the labels. */
const NOT_NAMES = new Set(["Cooldown", "Note", "Duration", "Range"]);

/** The labels opening the sentences of an English item text, in order. */
const sourceLabels = (source) => [...String(source ?? "").matchAll(SOURCE_LABEL)].map((m) => m[1]);

/** The effect names of an English item text, in order. */
export function effectNames(source) {
  return sourceLabels(source).filter((n) => !NOT_NAMES.has(n));
}

/** Up to six words and no figure before a colon; Thai has no full stop, so there a label follows a space. */
function outputLabels(output) {
  const thai = /\p{sc=Thai}/u.test(output);
  const start = thai ? String.raw`(?:^|(?<=\s))` : String.raw`(?:^|(?<=[.!?)。]\s+))`;
  // Thai: a name the service kept in Latin letters may hold spaces ("Armor Buster").
  const body = thai
    ? String.raw`(?:[A-Za-z][\w'’&-]*(?:\s+[A-Za-z][\w'’&-]*){0,4}|[^\s:：]{1,60}?)`
    : String.raw`[^\s.!?:：\d][^.!?:：\d]{0,60}?`;
  const re = new RegExp(`${start}(${body})(\\s?[:：])(?=\\s)`, "gu");
  return [...output.matchAll(re)]
    .filter((m) => m[1].trim().split(/\s+/).length <= 6)
    .map((m) => ({ index: m.index, text: m[1] }));
}

/**
 * Puts the source's effect names back ("Dissuasion :" → "Deter :"), keeping the language's spacing. When
 * label counts differ, only an opening one is restored.
 */
export function restoreEffectNames(output, source) {
  if (typeof output !== "string" || !output) return output;
  const names = sourceLabels(source);
  if (!effectNames(source).length) return output;
  const labels = outputLabels(output);
  let pairs;
  if (labels.length === names.length) pairs = labels.map((l, i) => [l, names[i]]);
  else if (labels[0]?.index === 0 && String(source).startsWith(`${names[0]}:`)) pairs = [[labels[0], names[0]]];
  else return output;
  let out = output;
  // From the end, so that the indexes before stay valid.
  for (const [label, name] of pairs.reverse()) {
    if (NOT_NAMES.has(name)) continue;
    out = out.slice(0, label.index) + name + out.slice(label.index + label.text.length);
  }
  return out;
}

// ── Effect names in the patch notes ────────────────────────────────

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Only after "Unique Passive -", "Passive -" or "Active -": elsewhere "Shield" or "Gift" are plain words. */
export function effectNamesPattern(names) {
  const list = [...new Set(names)]
    .filter((n) => n && n.length > 2)
    .sort((a, b) => b.length - a.length)
    .map(escape);
  return new RegExp(`(?<=\\b(?:Passive|Active)\\s?[-–]\\s?)(?:${list.join("|")})(?![\\p{L}\\p{N}])`, "gu");
}

/** "Passif unique - Dissuasion" → "Passif unique - Deter". */
export function restoreDashName(output, source) {
  if (typeof output !== "string") return output;
  const m = /^\s*(?:Unique\s+)?(?:Passive|Active)\s*[-–]\s*(.+?)\s*$/u.exec(String(source ?? ""));
  if (!m) return output;
  const dash = /\s[-–]\s/u.exec(output) ?? /[-–]/u.exec(output);
  if (!dash) return output;
  return `${output.slice(0, dash.index + dash[0].length)}${m[1]}`;
}

// ── Arcade sub-modes ───────────────────────────────────────────────

/** Sections named after Arcade sub-modes keep the game's titles. */
export const MODES_NAMED_SECTIONS = new Set(["arcade-mode"]);

/** Section titles of the other modes that keep the game's name, as the site already wrote "Draft Pick". */
export const MODE_SECTION_NAMES = new Set(["Draft Pick"]);

/** Sub-mode names that are no ordinary word, protected in prose too. */
export const SUB_MODE_NAMES = ["Brawl&Mirror", "Boommander", "Chess TD", "Deathbattle", "Magic Chess", "Shadow Brawl", "Mayhem"];

/** Ranks, currencies and emblems have French names in the French client: left to translation and polish. */
export const DATA_NAMES = [...SUB_MODE_NAMES];
