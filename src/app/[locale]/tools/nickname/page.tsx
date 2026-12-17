import type { Metadata } from "next";
import Link from "@/components/link";
import { ClickTrack } from "@/components/click-track";
import { GameTiles } from "@/components/game-tiles";
import { HeroTile } from "@/components/hero-tile";
import { NicknameGenerator } from "@/components/nickname-generator";
import { ToolHeader } from "@/components/tool-header";
import { Foldable } from "@/components/foldable";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { dataTool, metaPage } from "@/i18n/seo";
import { createT, messagesPage } from "@/i18n/translations";
import { serializeJsonLd } from "@/lib/html";
import { faqPageData } from "@/lib/structured-data";
import { GUIDE_LENGTH, SHOP_SOURCE, STYLES } from "@/lib/nicknames";
import { leadersOf, rankingFull } from "@/lib/tier-list";
import { ToolLayout } from "@/components/tool-layout";

type Params = { params: Promise<{ locale: Locale }> };

const PATH = "/tools/nickname";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.seo.nickname.title"),
    description: t("pages.seo.nickname.description", { n: STYLES.length }),
    path: PATH,
    card: true,
    keywords: [
      "mlbb stylish name",
      "ML stylish name",
      "nama ML keren",
      "pseudo stylé mlbb",
      "nickname generator",
      "Mobile Legends name symbols",
      "MLBB",
    ],
  });
}

const sectionTitle = "font-heading text-2xl font-bold text-chalk-100";
const sourceLink = "underline transition-colors hover:text-gold-400";

export default async function NicknamePage({ params }: Params) {
  const { locale } = await params;
  const t = createT(locale);
  const structuredData = dataTool(locale, {
    name: t("pages.nickname.title"),
    description: t("pages.seo.nickname.description", { n: STYLES.length }),
    path: PATH,
    category: "UtilitiesApplication",
  });
  // How to rename, which characters work, how long: what the searches that land here ask.
  const questions = ["4", "5", "6", "1", "2", "3"] as const;
  const answer = (q: string) => t(`pages.nickname.a${q}`, { min: GUIDE_LENGTH.min, max: GUIDE_LENGTH.max });
  const faqData = faqPageData(locale, {
    path: PATH,
    items: questions.map((q) => ({ question: t(`pages.nickname.q${q}`), answer: answer(q) })),
  });
  const top = leadersOf(rankingFull, 3);

  return (
    <ExtendMessages messages={messagesPage(locale, ["pages.nicknameUI"])}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqData) }} />}
      <ToolHeader
        path="/tools/nickname"
        title={t("pages.nickname.title")}
        lead={t("pages.nickname.lead", { n: STYLES.length })}
      />
      <ToolLayout
        className="py-10"
        aside={
          <>

        <p className="leading-relaxed text-chalk-300">
          {t("pages.nickname.drawLink")}{" "}
          <Link href="/tools/draw-calculator" className="font-semibold text-gold-400 hover:text-gold-500">
            {t("pages.nickname.drawLinkAction")} →
          </Link>
        </p>

        <Foldable label={t("common.method")}>
          <div className="space-y-10">
            <section aria-labelledby="how-title">
              <h2 id="how-title" className={sectionTitle}>
                {t("pages.nickname.howTitle")}
              </h2>
              <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
              <div className="mt-4 space-y-3 leading-relaxed text-chalk-300">
                <p>{t("pages.nickname.how1")}</p>
                <p>{t("pages.nickname.how2")}</p>
              </div>
            </section>

            <section aria-labelledby="rules-title">
              <h2 id="rules-title" className={sectionTitle}>
                {t("pages.nickname.rulesTitle")}
              </h2>
              <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
              <div className="mt-4 space-y-3 leading-relaxed text-chalk-300">
                <p>{t("pages.nickname.rule1")}</p>
                <p>{t("pages.nickname.rule2", { min: GUIDE_LENGTH.min, max: GUIDE_LENGTH.max })}</p>
                <p>{t("pages.nickname.rule3")}</p>
                <p>{t("pages.nickname.rule4")}</p>
              </div>
            </section>

            <section aria-labelledby="faq-title">
              <h2 id="faq-title" className={sectionTitle}>
                {t("pages.nickname.faqTitle")}
              </h2>
              <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
              <dl className="mt-4 space-y-5">
                {questions.map((q) => (
                  <div key={q}>
                    <dt className="font-semibold text-chalk-100">{t(`pages.nickname.q${q}`)}</dt>
                    <dd className="mt-1 leading-relaxed text-chalk-300">{answer(q)}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="sources-title" className="text-sm text-chalk-500">
              <h2 id="sources-title" className="font-semibold text-chalk-300">
                {t("pages.nickname.sourcesTitle")}
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  <a href={SHOP_SOURCE} rel="noopener" className={sourceLink}>
                    {t("pages.nickname.sourceShop")}
                  </a>
                </li>
                <li>
                  <a href={GUIDE_LENGTH.source} rel="noopener" className={sourceLink}>
                    {t("pages.nickname.sourceGuide")}
                  </a>
                </li>
              </ul>
            </section>
          </div>
        </Foldable>
          </>
        }
      >
        <NicknameGenerator />
        {/* Nickname in hand: the ranking, then the day's games. */}
        <ClickTrack category="Nickname">
          <section aria-labelledby="nickname-next" className="mt-12 border-t border-night-800 pt-8">
            <h2 id="nickname-next" className="type-section text-chalk-100">
              {t("pages.nickname.nextTitle")}
            </h2>
            <div aria-hidden className="eclat mt-3 h-[3px] w-24" />
            <p className="mt-3 text-sm text-chalk-400">{t("pages.nickname.nextLead")}</p>
            <ul className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {top.map((e) => (
                <li key={e.hero.slug}>
                  <HeroTile
                    href={`/heroes/${e.hero.slug}`}
                    name={e.hero.name}
                    portrait={e.hero.images.portrait ?? e.hero.images.icon}
                    sizes="(min-width: 640px) 14rem, 33vw"
                  />
                </li>
              ))}
            </ul>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3">
              <li>
                <Link
                  href="/tier-list"
                  data-track="Also see"
                  data-track-name="tier-list"
                  className="group bevel-lg flex h-full flex-col justify-end bg-night-900 p-4 transition-colors hover:bg-night-850"
                >
                  <span className="block font-heading text-lg font-bold text-chalk-100 group-hover:text-gold-300">{t("nav.tierList.label")}</span>
                  <span className="block text-sm text-chalk-400">{t("nav.tierList.desc")}</span>
                </Link>
              </li>
              <GameTiles t={t} />
            </ul>
          </section>
        </ClickTrack>
      </ToolLayout>
    </ExtendMessages>
  );
}
