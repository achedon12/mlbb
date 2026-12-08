# Translations

The site is available in **English (en, the default language), French (fr),
Italian (it), Spanish (es), Indonesian (id), Filipino (fil), Thai (th),
Brazilian Portuguese (pt) and Russian (ru)**. Nothing is translated at
runtime: everything is translated **once**, by hand or in CI, then committed
and cached. The application only reads static catalogues and data, per
language.

The list of languages lives in one place, `LOCALES` in `src/i18n/config.ts`.
The routes, `hreflang`, the sitemap, the language picker and the translate
scripts all derive from it (the scripts read that array from the file).

## What gets translated

- **The interface**: `src/i18n/messages/fr.json` is the source catalogue;
  every other `src/i18n/messages/<language>.json` is derived from it.
- **Content data**: lore, game modes and tier list notes (French source),
  items, skills, patch notes and skill combos (English source), in
  `src/data/game/<dataset>/<language>.json`. The sync writes the English
  source of items and skills (`items/en.json`, `skills/en.json`). Advance Server notes (English
  source) are translated by `scripts/advance-server.mjs`.
- **Articles**: `content/fr/<section>/*.md` → `content/<language>/…` (title,
  standfirst and body; Markdown markers are preserved).

## Scripts

- `scripts/translate-messages.mjs`: the interface catalogue. `{variables}`,
  `code` and the URLs of Markdown links are protected before translation; a
  message whose protected parts do not come back intact is left untranslated
  (and reported) rather than cached broken.
- `scripts/translate-data.mjs`: content data. Each dataset declares its
  source language, and the other languages are derived from it.
  `node scripts/translate-data.mjs patches combos` only processes the named
  datasets.
- `scripts/translate-articles.mjs`: Markdown articles.
- `scripts/advance-server.mjs --translation-only`: translates the saved
  Advance Server data without calling the wiki.

Every script accepts `--locale id` (repeatable, or comma separated) to only
produce the named languages, for example when adding one: a language can be
translated before it is added to `LOCALES`.

Every script caches its sentences (`scripts/translations-messages.json` for the
interface, `scripts/translations-data/<target>.json` for data and articles,
one file per target language so that none nears GitHub's size limits; keyed
by language and text, committed): a sentence already translated never goes
back over the network.

## Language codes

The code is the URL segment, so it stays lowercase and without a region:
`/pt` is Brazilian Portuguese. The region appears where it means something:
`lang="pt-BR"` and `hreflang="pt-BR"` (`LOCALE_HTML`, `LOCALE_HREFLANG` in
`src/i18n/config.ts`); every other `hreflang` is the bare code, so `fr` or
`es` reach readers outside France and Spain. Browsers sending Tagalog (`tl`)
get the Filipino site.

Dates and numbers go through `LOCALE_INTL`: the `lang` code, except Thai,
forced to the Gregorian calendar (its default counts years in the Buddhist
era, 2569 for 2026).

Rajdhani (headings) has no Cyrillic or Thai and Inter (body) no Thai: the
Russian and Thai pages load Play, Chakra Petch and Noto Sans Thai
(`src/app/[locale]/layout.tsx`, `:lang()` rules in `globals.css`).

## Game vocabulary and hand corrections

- `scripts/translation-glossary.mjs` holds per-language game vocabulary applied
  to the output (not to the cache). Indonesian players keep most MOBA terms in
  English ("hero", "skin", "build", "counter", "win rate", "Gold Lane"), which
  the service would otherwise translate literally. Hero stories are left out.
- Filipino, Thai, Portuguese and Russian have their own rules and a
  glossary each in `docs/glossary/`: what players of that market call
  heroes, builds, counters, lanes and ranks. Thai rules match without word
  boundaries (Thai has no spaces), Russian ones list each case form.
- Hero names are put back in the game's spelling after translation
  (`restoreNames`): the service writes them in Cyrillic or Thai letters, or
  translates them outright ("Moskov" as Moscow). The rendering of each name
  is cached like any text; names that are dictionary words in a language are
  left alone.
- `scripts/translations-messages-overrides.json` holds hand corrections of the
  interface, per language and message key, together with the French text they
  correct. They win over the machine translation and survive reruns; when the
  French text changes, the correction is ignored with a warning, so it can be
  reviewed.

## Running a translation

```bash
npm run translate
```

This shortcut chains the three scripts. Since the cache is committed, only new
text gets translated. The weekly full sync (CI, every Monday) runs it
automatically.

## Adding a language

1. Translate first: `npm run translate:messages -- --locale xx`, then
   `translate:data` and `translate:articles` with the same option, and
   `node scripts/advance-server.mjs --translation-only --locale xx`.
2. Add the code to `LOCALES` in `src/i18n/config.ts`, then follow the type
   checker: every `Record<Locale, …>` table (language name, `lang` code, Open
   Graph locale, error page texts, server time examples) needs its entry, and
   `src/lib/data.ts`, `src/lib/advance-server.ts` and
   `src/i18n/translations.ts` import the new files.
3. Outside the type checker: the service worker's offline table
   (`public/sw.js`), the smoke check's locale list
   (`scripts/smoke-check-rules.mjs`), the server time groups
   (`tools.serverTime.group` in `fr.json`) and the catalogue tests.
4. A script the site fonts lack needs a fallback font (see above), and a
   glossary in `docs/glossary/` with its rules.
5. The Discord bot has its own languages (`bot/src/i18n/locales.ts`): the
   dashboard only offers those (`BOT_LOCALES`).
