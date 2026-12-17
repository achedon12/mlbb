/**
 * Rules telling a final official visual from a pre-release, altered, misshapen or duplicate one. Shared by
 * the audit, the site (`src/lib/listed.ts`) and the tests.
 */
import { ARTWORK_MIN_WIDTH, alteredArtwork, isProvisionalFile, isWithheldArtwork } from "./gallery.mjs";

/** Width/height ratio and minimum width per kind: artworks 16:9, portraits 240 x 390 (0.62), icons square. */
export const VISUAL_SHAPES = {
  artwork: { ratio: [1.5, 2.1], minWidth: ARTWORK_MIN_WIDTH },
  portrait: { ratio: [0.5, 0.75], minWidth: 180 },
  icon: { ratio: [0.9, 1.1], minWidth: 64 },
};

/** Kind of a hero visual from its local path, or null for any other visual. */
export function visualKind(path) {
  if (!/\/visuels\/heros\//.test(path)) return null;
  if (/\/illustrations\//.test(path)) return "artwork";
  if (/\/skins\//.test(path) || /\/portrait\.webp$/.test(path)) return "portrait";
  if (/\/icone\.webp$/.test(path)) return "icon";
  return null;
}

/** Hero slug of a hero visual's path ("/visuels/heros/<slug>/…"), or "". */
export const heroOfPath = (path) => String(path).match(/\/heros\/([^/]+)\//)?.[1] ?? "";

/** "low-resolution", "ratio" or null; unknown sizes are not held against it. */
export function shapeIssue(kind, width, height) {
  const shape = VISUAL_SHAPES[kind];
  if (!shape || !width || !height) return null;
  const ratio = width / height;
  if (ratio < shape.ratio[0] || ratio > shape.ratio[1]) return "ratio";
  if (width < shape.minWidth) return "low-resolution";
  return null;
}

/**
 * Issue categories, most serious first: `pre-release`, `altered`, `withheld`, `ratio`, `low-resolution`,
 * `unknown-source` (no manifest entry).
 */
export function visualIssues({ path, source, width, height }) {
  const kind = visualKind(path);
  const issues = [];
  const file = source?.file;
  if (file && isProvisionalFile({ name: file })) issues.push("pre-release");
  if (file && kind === "artwork" && alteredArtwork({ name: file })) issues.push("altered");
  if (file && kind === "artwork" && isWithheldArtwork(heroOfPath(path), file)) issues.push("withheld");
  const shape = shapeIssue(kind, width, height);
  if (shape) issues.push(shape);
  if (!file) issues.push("unknown-source");
  return issues;
}

/**
 * An unclaimed artwork is provisional this long after upload: the wiki often replaces pre-release
 * artworks within weeks; older ones are skins the catalogue lacks or misspells.
 */
export const PROVISIONAL_DAYS = 60;

/** Recent, or of unknown upload date. */
export function isProvisionalUpload(timestamp, now = Date.now()) {
  const uploaded = Date.parse(timestamp ?? "");
  return Number.isNaN(uploaded) || now - uploaded < PROVISIONAL_DAYS * 86_400_000;
}

/** Groups of 2+ paths with the same wiki SHA-1 or the same bytes on disk. */
export function duplicateGroups(entries) {
  const groups = new Map();
  for (const e of entries) {
    for (const key of [e.sha1 && `sha1:${e.sha1}`, e.hash && `hash:${e.hash}`].filter(Boolean)) {
      const group = groups.get(key) ?? new Set();
      group.add(e.path);
      groups.set(key, group);
    }
  }
  const seen = new Set();
  const out = [];
  for (const group of groups.values()) {
    if (group.size < 2) continue;
    const id = [...group].sort().join("|");
    if (seen.has(id)) continue;
    seen.add(id);
    out.push([...group].sort());
  }
  return out;
}
