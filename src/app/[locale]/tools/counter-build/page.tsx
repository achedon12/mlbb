import type { Metadata } from "next";
import { CounterBuild, type CounterBuildData, type CounterLabel } from "@/components/counter-build";
import Link from "@/components/link";
import { ToolHeader } from "@/components/tool-header";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { dataTool, metaPage } from "@/i18n/seo";
import { createT, messagesPage } from "@/i18n/translations";
import { itemImage, spellImage, spellName, talentImage, talentName } from "@/lib/build-catalog";
import { COUNTER_ITEMS, COUNTER_SPELLS, COUNTER_TALENTS, counterTraits, THRESHOLDS } from "@/lib/counter-build";
import { allHeroes, currentItemsFor, itemsFor, skills } from "@/lib/data";
import { longDate, patchCurrent } from "@/lib/freshness";
import { serializeJsonLd } from "@/lib/html";

type Params = { params: Promise<{ locale: Locale }> };

const PATH = "/tools/counter-build";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.seo.counterBuild.title"),
    description: t("pages.seo.counterBuild.description", { n: allHeroes.length }),
    path: PATH,
    card: true,
    keywords: ["counter build", "anti-heal", "items", "enemy team", "Mobile Legends", "MLBB"],
  });
}

const sectionTitle = "font-heading text-2xl font-bold text-chalk-100";

function counterData(locale: Locale): CounterBuildData {
  const t = createT(locale);
  const english = skills("en");
  const localItems = new Map(itemsFor(locale).map((o) => [o.slug, o.name]));
  const items: Record<string, CounterLabel> = Object.fromEntries(
    COUNTER_ITEMS.map((slug) => [slug, { name: localItems.get(slug) ?? slug, image: itemImage(slug), href: `/items/${slug}` }]),
  );
  const spells: Record<string, CounterLabel> = Object.fromEntries(
    COUNTER_SPELLS.map((key) => [key, { name: spellName(t, key), image: spellImage(key), href: `/spells/${key}` }]),
  );
  const talents: Record<string, CounterLabel> = Object.fromEntries(
    COUNTER_TALENTS.map((key) => [key, { name: talentName(t, key), image: talentImage(key) }]),
  );
  return {
    heroes: allHeroes.map((h) => ({
      slug: h.slug,
      name: h.name,
      lanes: h.lanes,
      roles: h.roles,
      icon: h.images.icon ?? h.images.portrait,
    })),
    // English skill texts: the rules read the wiki's wording, whatever the page's language.
    traits: Object.fromEntries(
      allHeroes.map((h) => [h.slug, counterTraits(h, (english[h.slug] ?? []).map((s) => s?.description ?? null))]),
    ),
    available: currentItemsFor("en").map((o) => o.slug),
    labels: { item: items, spell: spells, talent: talents },
  };
}

export default async function CounterBuildPage({ params }: Params) {
  const { locale } = await params;
  const t = createT(locale);
  const structuredData = dataTool(locale, {
    name: t("pages.counterBuild.title"),
    description: t("pages.seo.counterBuild.description", { n: allHeroes.length }),
    path: PATH,
    category: "GameApplication",
  });
  const link = "font-semibold text-gold-400 transition-colors hover:text-gold-500";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <ToolHeader path={PATH} title={t("pages.counterBuild.title")} lead={t("pages.counterBuild.lead")} />
      <div className="tool-enter page-wrap space-y-12 py-8">
        <ExtendMessages messages={messagesPage(locale, ["pages.counterBuildUI", "draftUI"])}>
          <CounterBuild data={counterData(locale)} />
        </ExtendMessages>

        <section aria-labelledby="method-title" className="max-w-3xl">
          <h2 id="method-title" className={sectionTitle}>
            {t("pages.counterBuild.methodTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <div className="mt-4 space-y-3 leading-relaxed text-chalk-300">
            <p>{t("pages.counterBuild.method1")}</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>{t("pages.counterBuild.ruleHeal", { n: THRESHOLDS.heal })}</li>
              <li>{t("pages.counterBuild.ruleDamage", { n: THRESHOLDS.physical })}</li>
              <li>{t("pages.counterBuild.ruleBasicAttack", { n: THRESHOLDS.basicAttack })}</li>
              <li>{t("pages.counterBuild.ruleControl", { n: THRESHOLDS.control })}</li>
              <li>{t("pages.counterBuild.ruleTanky", { n: THRESHOLDS.tanky })}</li>
              <li>{t("pages.counterBuild.ruleBurst", { n: THRESHOLDS.burst })}</li>
            </ul>
            <p>{t("pages.counterBuild.method2")}</p>
            <p className="text-sm text-chalk-500">
              {t("pages.counterBuild.dataOn", { date: longDate(locale), v: patchCurrent.version })}
            </p>
          </div>
          <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/items" className={link}>
              {t("pages.counterBuild.itemsLink")} →
            </Link>
            <Link href="/draft" className={link}>
              {t("pages.counterBuild.draftLink")} →
            </Link>
            <Link href="/tools/matchups" className={link}>
              {t("pages.counterBuild.matchupsLink")} →
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
