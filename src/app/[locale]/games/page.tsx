import type { Metadata } from "next";
import { ArcadeCard } from "@/components/arcade-card";
import { DailySummary } from "@/components/daily-summary";
import { DiscordInvite } from "@/components/discord-invite";
import { ToolHeader } from "@/components/tool-header";
import type { Locale } from "@/i18n/config";
import { metaPage } from "@/i18n/seo";
import { createT } from "@/i18n/translations";
import { DAILY_GAMES, GAME_KEY } from "@/lib/daily-games";
import { serializeJsonLd } from "@/lib/html";
import { TOOL_GROUPS } from "@/lib/sections";
import { site } from "@/lib/site";
import { faqPageData } from "@/lib/structured-data";

type Params = { params: Promise<{ locale: Locale }> };

const GAMES = [...DAILY_GAMES.map((id) => ({ href: `/${id}`, key: GAME_KEY[id] as string })), { href: "/mlbbdle", key: "mlbbdle" }, { href: "/quiz", key: "quiz" }];

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.seo.games.title"),
    description: t("pages.seo.games.description"),
    path: "/games",
    card: true,
    keywords: ["mobile legends games", "MLBB daily games", "mobile legends quiz", "MLBB browser games", "guess the MLBB hero"],
  });
}

export default async function GamesPage({ params }: Params) {
  const { locale } = await params;
  const t = createT(locale);
  const entries = TOOL_GROUPS.flatMap((g) => g.entries);
  const games = GAMES.flatMap((g) => {
    const entry = entries.find((e) => e.href === g.href);
    return entry ? [{ ...g, entry, name: t(`nav.${g.key}.label`), lead: t(`pages.${g.key}.lead`) }] : [];
  });
  const questions = [1, 2].map((n) => ({ question: t(`pages.dailyGame.q${n}`), answer: t(`pages.dailyGame.a${n}`) }));
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t("pages.games.title"),
    numberOfItems: games.length,
    itemListElement: games.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, description: g.lead, url: `${site.url}/${locale}${g.href}` })),
  };
  const faq = faqPageData(locale, { path: "/games", items: questions });
  const h2 = "font-heading text-2xl font-bold text-chalk-100";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(list) }} />
      {faq && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faq) }} />}
      <ToolHeader path="/games" title={t("pages.games.title")} lead={t("pages.games.lead")} crumbs={[{ name: t("nav.games.label") }]} />
      <div className="tool-enter page-wrap space-y-14 py-8 sm:py-12">
        <section aria-labelledby="games-list">
          <h2 id="games-list" className={h2}>
            {t("pages.games.listTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-6">
            {games.map((g, i) => (
              <li key={g.href} className={i < 3 ? "lg:col-span-2" : i === 3 ? "lg:col-span-3" : "sm:col-span-2 lg:col-span-3"}>
                <ArcadeCard entry={g.entry} label={g.name} desc={t(`nav.${g.key}.desc`)} cta={t("pages.toolsHub.play")} size="game" />
              </li>
            ))}
          </ul>
        </section>

        {/* Below the list: filled in after loading, it would push the games down. */}
        <DailySummary />

        <section aria-labelledby="games-rules" className="max-w-3xl">
          <h2 id="games-rules" className={h2}>
            {t("pages.dailyGame.rulesTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <dl className="mt-4 space-y-5">
            {games.map((g) => (
              <div key={g.href}>
                <dt className="font-semibold text-chalk-100">{g.name}</dt>
                <dd className="mt-1 leading-relaxed text-chalk-300">{g.lead}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="games-questions" className="max-w-3xl">
          <h2 id="games-questions" className={h2}>
            {t("pages.dailyGame.faqTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <dl className="mt-4 space-y-5">
            {questions.map((q) => (
              <div key={q.question}>
                <dt className="font-semibold text-chalk-100">{q.question}</dt>
                <dd className="mt-1 leading-relaxed text-chalk-300">{q.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        <DiscordInvite t={t} context="daily" />
      </div>
    </>
  );
}
