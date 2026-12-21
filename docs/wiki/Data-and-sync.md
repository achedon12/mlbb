# Data and sync

All data is **committed** to the repository. The scripts only **refresh** it:
they run on demand (or in CI), then their output is committed.

## Sources

- **Fandom wiki** (`mobilelegends.fandom.com`): roster, skills, skins, items,
  patch notes, hero lore, game modes.
- **Community API** (`arena.rone.dev`): statistics (win rates, counters),
  fallback skill icons, lore teasers.
- **Liquipedia** (`liquipedia.net/mobilelegends`, MediaWiki API, CC BY-SA 3.0):
  esports tournaments, standings, drafts, rosters and lineups. Read with
  `npm run sync:esports` under the API terms (identified User-Agent, two
  seconds between requests, a revision cache).

> The sync collects no player's match statistics: Moonton does not publish them.

## Commands

| Command | What it does |
| --- | --- |
| `npm run sync` | Re-reads the sources and regenerates `src/data/game/` |
| `npm run sync -- --images` | Same, and also downloads the visuals locally |
| `npm run sync:evolution` | Measurements only: trends, teammates, game lengths, history |
| `node scripts/sync.mjs --combos` | Skill combos only (`combos.json`) |
| `npm run translate` | Translates the interface, content data and articles (see [Translations](Translations)) |
| `npm run watch` | Snapshot of the Watch page feeds (`watch.json`) |
| `npm run sync:esports` | Esports tournaments (`esports.json`) and pro players and teams (`esports-players.json`) |

## What the sync produces

`src/data/game/`: `heroes.json`, `skins.json`, `items.json`, `skills.json`,
`patches.json` (list and detail), `statistics.json` (ranking, counters,
builds, guides, teammates, relations), `stories.json`, `modes.json`,
`ranks.json`, `names.json`, `evolution.json`, `combos.json`, `duos.json`,
`visuals.json` (the visuals tables) and `sync.json` (the run's timestamp).
`npm run sync:esports` writes `esports.json` (tournaments, standings, hero
counts, latest drafts) and `esports-players.json` (rosters, then every played
match with its drafts and the five players of each side, one line per entry).
Liquipedia enters picks in the roster's lane order; the player of each hero
comes from the starters, adjusted by the substitutions the match lists. It
records no kills, deaths or assists for Mobile Legends, so there is no KDA.
`npm run watch` writes `watch.json`, and `npm run translate` writes the
per-language versions (`stories/`, `skills/`, `modes/`, `items/`,
`patches/`, `combos/`, `tier-notes/`, one `<language>.json` each).

Hero stories and game modes are also written to `stories/en.json` and
`modes/en.json`, the files the English pages read and the source every other
language is translated from: the lore is never translated back into English
from another language.

Wiki markup is turned into plain text by `scripts/wikitext.mjs` (links,
templates and their parameters, headings, tables, entities). Before writing,
the sync checks every text it is about to save (`scripts/markup-guard.mjs`):
a leftover such as `[[`, `{{`, `|image=`, `===` or `Resource#Rage` is
reported with its path, as a warning annotation on the CI run, so a new wiki
template is noticed at the first sync.

The long history (`evolution.json`, key `history`) keeps the last 90 days
day by day; older weeks are reduced to their average (under `weeks`), and
the hero page draws them back as one continuous curve.

## In continuous integration

The **Data sync** workflow (`data-sync.yml`) runs every night
at 03:30 UTC: measurements only from Tuesday to Sunday, the full sync on
Monday (which also translates, takes the Watch snapshot and checks that the
site builds). Changed data is committed directly to `main`, the production
branch, and then deployed. An API outage only produces a warning: the previous
measurements and the history are kept.

## Branches and deployment

History is linear: no merge commits. `main` only ever moves forward by
fast-forward, and so does `develop`, except when **Align develop** replays it
on top of `main` (see below).

- `develop` is ongoing work: pull requests target it (merged by *rebase* or
  *squash*), tests run on it, nothing is deployed from it.
- `main` is production: every push to it triggers the **Docker image**
  workflow (`docker.yml`), which builds the image, then deploys. To publish,
  move `main` up to `develop` once **Quality** and **Tests** are green on
  `develop`:

  ```bash
  git push origin develop:main
  ```

  or use the **Publish to production** button (`publish.yml`, *Actions* tab),
  which does the same after checking CI. GitHub rejects any push to `main` that
  is not a fast-forward, or whose commit has not passed CI.
- The sync pushes its data to `main` every night, then **Align develop**
  (`align-develop.yml`) carries it over to `develop`: a fast-forward if
  `develop` has nothing new, otherwise its unpublished commits are replayed on
  top of `main` (rebase). Locally, pull `develop` with `git pull --rebase`.
- Sync, publishing and alignment push with the deploy key `SYNC_DEPLOY_KEY`,
  the only one allowed to bypass the protections.

Deployment goes over SSH: the server pulls `main`, then runs
`sh scripts/deploy.sh` (the release rolls out through the standby slot and ends on the primary, see the README's Deployment section). It stays inactive until these repository
settings are filled in (*Settings → Secrets and variables → Actions*):

| Name | Type | Content |
| --- | --- | --- |
| `DEPLOY_HOST` | variable | Server host |
| `DEPLOY_USER` | variable | SSH user, member of the `docker` group |
| `DEPLOY_PATH` | variable | Folder of the repository clone on the server |
| `DEPLOY_PORT` | variable | SSH port (22 by default) |
| `DEPLOY_SSH_KEY` | secret | Private key authorized on the server |
| `DEPLOY_KNOWN_HOSTS` | secret | Server fingerprint (`ssh-keyscan -p <port> <host>`, checked by hand) |
| `SYNC_DEPLOY_KEY` | secret | Private key of a repository deploy key, with write access |

Protections (*Settings → Rules → Rulesets*), with the deploy key
(*Deploy keys*) allowed to bypass them:

- **`main`**: linear history, required `verify` (Quality), `Unit and functional
  tests` and `Browser (Playwright)` checks (the commit must have passed them on
  `develop`), no force push, no deletion.
- **`develop`**: linear history, no force push, no deletion.
- **`pull-requests`** (on both branches): every pull request must pass the same
  checks plus `Generated files untouched`, and be approved by the repository owner, declared
  in `.github/CODEOWNERS`; a new commit dismisses the approval. The owner
  bypasses this rule to push directly.

Merge commits are disabled in the repository settings: only *squash* and
*rebase* remain available.

Without `SYNC_DEPLOY_KEY`, the sync pushes with `GITHUB_TOKEN` (rejected if
`main` is protected) and calls the deployment and the alignment itself.

## Workflows

The names are the ones shown in the *Actions* tab.

| Workflow | File | Runs on | What it does |
| --- | --- | --- | --- |
| Quality | `quality.yml` | pushes to `main` and `develop`, pull requests | Lint, type check, build, and checks that the generated data is present |
| Tests | `tests.yml` | pushes to `main` and `develop`, pull requests | Unit and functional tests (Vitest), browser tests (Playwright, Chromium) and the content smoke check on a production build |
| Security | `security.yml` | pushes to `main` and `develop`, pull requests, every Monday | Code analysis with CodeQL, dependency audit with `npm audit` |
| Docker image | `docker.yml` | pushes to `main`, pull requests touching the image | Builds the image; on `main`, deploys over SSH, waits for `/api/health`, then runs the content smoke check against production |
| Data sync | `data-sync.yml` | every night, manual | Nightly sync, see above |
| Align develop | `align-develop.yml` | pushes to `main`, called by the sync, manual | Carries `main` over to `develop` |
| Publish to production | `publish.yml` | manual | Fast-forwards `main` to `develop` after checking CI |
| Workflows | `workflow-audit.yml` | changes under `.github/` | Audits the workflows themselves: actionlint (syntax, expressions, shell) and zizmor (security) |
| Generated files | `generated-files.yml` | pull requests | Fails if a pull request touches `src/data/game/` or `public/visuels/` |
| Merge conflicts | `merge-conflicts.yml` | pushes to `main` and `develop`, pull request updates | Labels conflicting pull requests `merge conflict`, with a comment asking for a rebase |
| Review | `review.yml` | reviews, labels, "Ready for review" | Changes requested: back to draft with `changes requested`; ready for review again: `ready for review` |
| Welcome | `welcome.yml` | a contributor's first pull request to `develop` | A welcome message when it is opened, a thank-you when it is merged |
| Stale issues | `stale-issues.yml` | every day, manual | Labels issues `stale` after two months without activity and closes them two weeks later; issues labelled bug, enhancement, data, accessibility, good first issue or help wanted, and pull requests, are never affected |

### Content smoke check

A status code says nothing about what a page shows: a title reading
"Best {plural} in MLBB", an empty legal page, an untranslated emblem name or an
API answering `{connecte}` instead of `{connected}` all answer 200.
`scripts/smoke-check.mjs` fetches a representative set of pages in every
language (the table lives in `scripts/smoke-check-rules.mjs` and is resolved
against the sitemap) and the endpoints the client reads, then fails with the
list of every problem: status, an empty title or one containing `{`, a
`{placeholder}` in the visible text or the meta description, too few words in
the main content, `<html lang>`, expected translations, JSON shapes, the
sitemap, and a 404 for a missing page.

The sitemap check follows the index: `/sitemap.xml` must be a valid
`<sitemapindex>` listing exactly the child sitemaps named in
`SITEMAP_CHILDREN` (the same list as `SITEMAPS` in `src/lib/sitemap.ts`), each
child must answer 200 with XML, be a valid `<urlset>` with absolute URLs, and
the children together must hold more than 1000 URLs with none listed twice.
The page table is resolved against that union.

### Sitemap

`/sitemap.xml`, the address submitted to Search Console and named in
`robots.txt`, is a sitemap index. It lists one child sitemap per page type,
`/sitemaps/<name>.xml`: `pages` (home, hubs, tools, fixed texts, lore, game
modes, the esports hub, skin calendars), `tier-lists`, `heroes`, `hero-counters`,
`hero-duos`, `hero-skins`, `compare`, `items`, `emblems-spells`, `events`,
`esports` (tournaments, their player statistics, pro players and teams),
`patch-notes` and `news`. Search Console then reports submitted and indexed
pages for each type separately. The entries are built in `src/lib/sitemap.ts`
and distributed by path pattern; a new route lands in `pages` unless a pattern
claims it. Adding a child means adding it to `SITEMAPS` and to
`SITEMAP_CHILDREN` in `scripts/smoke-check-rules.mjs` (a unit test checks the
two lists match). Image pages have their own `/sitemap-images.xml`.

It runs in *Tests* against the production build (the browser spec
`tests/e2e/content.spec.ts` reuses the same table in Chromium and also fails on
console errors), and in *Docker image* right after every deployment, against
`vars.SITE_URL` (default `https://mlbbdex.com`): a red deployment means
production serves broken content. To run it by hand:

```bash
node scripts/smoke-check.mjs https://mlbbdex.com
# or against a local production build
npm run build && PORT=3009 npm start
node scripts/smoke-check.mjs http://127.0.0.1:3009
```

When a route moves, update the table: a path missing from the sitemap fails
the check instead of being skipped.
