/**
 * Translation shape of the detailed patches, apart from `translate-data.mjs` (which runs on load) for tests.
 */
import { IMPLICIT_SUBSECTION } from "./patch-parser.mjs";
import { translateHtml } from "./translation-html.mjs";

/** Older parsers wrote this French label; old `patches.json` files may still carry it. */
const LEGACY_IMPLICIT_SUBSECTION = "Attributs";

/** The implicit subsection always goes to the translator under the parser's English label. */
export function sectionName(s) {
  if (s.category) return s.name;
  return s.name === IMPLICIT_SUBSECTION || s.name === LEGACY_IMPLICIT_SUBSECTION ? IMPLICIT_SUBSECTION : s.name;
}

/** Names, epithets (they also name the artwork), values, anchors and links are left as is. */
export const patchesRebuild = (d, t) =>
  Object.fromEntries(
    Object.entries(d).map(([version, p]) => [
      version,
      {
        ...p,
        toc: p.toc.map((s) => ({ ...s, title: t(s.title) })),
        sections: p.sections.map((s) => ({ ...s, title: t(s.title), html: translateHtml(s.html, t) })),
        newHeroes: p.newHeroes.map((n) => ({
          ...n,
          lore: n.lore.map(t),
          feature: t(n.feature),
          skills: n.skills.map((c) => ({ ...c, role: t(c.role), description: c.description.map(t) })),
        })),
        adjustments: p.adjustments.map((a) => ({
          ...a,
          intro: t(a.intro),
          sections: a.sections.map((s) => ({
            ...s,
            name: s.category ? s.name : t(sectionName(s)),
            category: t(s.category),
            changes: s.changes.map((c) => ("text" in c ? { ...c, text: t(c.text) } : { ...c, label: t(c.label) })),
          })),
        })),
      },
    ]),
  );
