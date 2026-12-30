import { describe, expect, it } from "vitest";
import { fitTitle, TITLE_MAX } from "@/i18n/seo";
import { createT } from "@/i18n/translations";
import { frenchOf } from "@/lib/counters";
import { titleHero } from "@/lib/hero-title";
import { allHeroes, counters, heroesBySlug } from "@/lib/data";
import { ROLES } from "@/lib/draft";
import { monthYear, patchCurrent } from "@/lib/freshness";
import { MEASURED_RANKS } from "@/lib/measured-ranks";
import { pairsSitemap } from "@/lib/pairs";
import { FILTERS_LANE, FILTERS_ROLE } from "@/lib/tier-list-filters";

/** A search result shows about 60 characters; French is the source language, so it is held to the limit. */
const t = createT("fr");
const v = patchCurrent.version;
const month = monthYear("fr");
const names = (name: string) => ({ name, ofName: frenchOf(name) });

function titles(): { page: string; title: string }[] {
  const out: { page: string; title: string }[] = [];
  const add = (page: string, title: string) => out.push({ page, title });

  for (const h of allHeroes) {
    // Same switches as the hero and counters pages: a long name takes the
    // shorter title, which must fit in turn.
    add(`hero ${h.slug}`, titleHero(t, h.name, "S", v));
    const full = t("pages.heroCounters.metaTitle", { ...names(h.name), v });
    add(
      `counters ${h.slug}`,
      full.length > TITLE_MAX ? t("pages.heroCounters.metaTitleShort", { ...names(h.name), v }) : full,
    );
    add(`duos ${h.slug}`, t("pages.duos.metaTitle", { ...names(h.name), v }));
  }

  for (const segment of pairsSitemap(counters, (s) => heroesBySlug.has(s))) {
    const [a, b] = segment.split("-vs-").map((s) => heroesBySlug.get(s)!.name);
    add(`compare ${segment}`, t("pages.versus.metaTitle", { a, b, v }));
  }

  for (const rank of MEASURED_RANKS) {
    const markers = { month, v, rank: t(`measuredRanks.${rank}`) };
    // As the pages do: a title past the limit drops its "(patch …)".
    add(`tier-list ${rank}`, rank === "all" ? t("pages.seo.tierList.title", markers) : fitTitle(t("pages.seo.tierList.titleRank", markers)));
    add(
      `statistics ${rank}`,
      fitTitle(t(rank === "all" ? "pages.statistics.metaTitle" : "pages.statistics.metaTitleRank", markers)),
    );
  }
  const markers = { month, v };
  for (const f of FILTERS_LANE) {
    add(`tier-list lane ${f.value}`, t("pages.seo.tierLane.title", { ...markers, lane: t(`pages.tierList.laneSeo.${f.value}`) }));
  }
  for (const f of FILTERS_ROLE) {
    add(
      `tier-list role ${f.value}`,
      t("pages.seo.tierRole.title", {
        ...markers,
        role: t(`roles.${f.value}`),
        plural: t(`pages.tierList.rolePlural.${f.value}`),
      }),
    );
  }
  for (const role of ROLES) {
    add(
      `heroes role ${role}`,
      t("pages.seo.heroesRole.title", {
        role: t(`roles.${role}`),
        plural: t(`pages.tierList.rolePlural.${role}`),
        n: allHeroes.filter((h) => h.roles.includes(role)).length,
        v,
      }),
    );
  }
  add("heroes", t("pages.seo.heroes.title", { n: allHeroes.length, v }));
  add("patch notes", t("pages.seo.patchNotes.title", { v }));
  add("patch", t("pages.seo.patch.title", { v }));
  add("map", t("pages.seo.map.title"));
  add("events", t("pages.seo.events.title"));
  add("events month", t("pages.events.month.title", { month }));
  add("advance server", t("pages.advanceServer.seo.titleHub", { v }));
  add("advance server version", t("pages.advanceServer.seo.title", { v }));
  add("advance server archive", t("pages.advanceServer.archived.seoTitle", { v }));
  return out;
}

describe("page titles", () => {
  it(`keep the main page types under ${TITLE_MAX} characters`, () => {
    const long = titles().filter((x) => x.title.length > TITLE_MAX);
    expect(long.map((x) => `${x.page} (${x.title.length}): ${x.title}`)).toEqual([]);
  });
});

describe("fitTitle", () => {
  it("keeps a title within the limit as it is", () => {
    expect(fitTitle("Tier list MLBB (patch 2.2.38a)")).toBe("Tier list MLBB (patch 2.2.38a)");
  });
  it("drops the closing parenthesis of a title past the limit", () => {
    const long = "Stats MLBB Honneur mythique : winrate et bans (patch 2.2.38a)";
    expect(fitTitle(long)).toBe("Stats MLBB Honneur mythique : winrate et bans");
  });
});
