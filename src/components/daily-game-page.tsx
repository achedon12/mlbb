import type { ReactNode } from "react";
import { DiscordInvite } from "@/components/discord-invite";
import Link from "@/components/link";
import { ToolHeader } from "@/components/tool-header";
import type { Locale } from "@/i18n/config";
import { dataTool, metaPage } from "@/i18n/seo";
import { createT } from "@/i18n/translations";
import { DAILY_GAMES, GAME_KEY, type DailyGameId } from "@/lib/daily-games";
import { serializeJsonLd } from "@/lib/html";
import { faqPageData } from "@/lib/structured-data";

/** Page of a newer daily game: its header, the game, its rules, its questions and the other games. Texts under `pages.<key>`. */
export function DailyGamePage({ id, locale, rules, links, children }: {
  id: DailyGameId;
  locale: Locale;
  /** Number of `rule1`, `rule2`… lines. */
  rules: number;
  /** Pages that help with this game: path and `nav.<key>` of its label. */
  links: { href: string; key: string }[];
  /** The game, inside the `ExtendMessages` of its page. */
  children: ReactNode;
}) {
  const t = createT(locale);
  const key = GAME_KEY[id];
  const structuredData = {
    ...dataTool(locale, {
      name: t(`nav.${key}.label`),
      description: t(`pages.seo.${key}.description`),
      path: `/${id}`,
      category: "GameApplication",
    }),
    "@type": ["WebApplication", "Game"],
    genre: "Puzzle",
  };
  const questions = [`pages.${key}.q1`, `pages.${key}.q2`, "pages.dailyGame.q1", "pages.dailyGame.q2"].map((q) => ({
    question: t(q),
    answer: t(q.replace(/q(\d)$/, "a$1")),
  }));
  const faq = faqPageData(locale, { path: `/${id}`, items: questions });
  const others = [{ href: "/games", key: "games" }, ...DAILY_GAMES.filter((g) => g !== id).map((g) => ({ href: `/${g}`, key: GAME_KEY[g] as string })), { href: "/mlbbdle", key: "mlbbdle" }, { href: "/quiz", key: "quiz" }, ...links];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      {faq && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faq) }} />}
      <ToolHeader path={`/${id}`} title={t(`nav.${key}.label`)} lead={t(`pages.${key}.lead`)} crumbs={[{ name: t("nav.games.label"), href: "/games" }, { name: t(`nav.${key}.label`) }]} />
      <div className="tool-enter mx-auto max-w-5xl space-y-14 px-4 py-8 sm:py-10">
        {children}

        <section aria-labelledby="how-to-play">
          <h2 id="how-to-play" className="font-heading text-2xl font-bold text-chalk-100">
            {t("pages.dailyGame.rulesTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-chalk-300">
            {Array.from({ length: rules }, (_, i) => (
              <li key={i}>{t(`pages.${key}.rule${i + 1}`)}</li>
            ))}
            <li>{t("pages.dailyGame.ruleDaily")}</li>
          </ul>
        </section>

        <section aria-labelledby="questions">
          <h2 id="questions" className="font-heading text-2xl font-bold text-chalk-100">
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

        <section aria-labelledby="more-games">
          <h2 id="more-games" className="font-heading text-2xl font-bold text-chalk-100">
            {t("pages.dailyGame.moreTitle")}
          </h2>
          <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
          <ul className="mt-3 flex flex-wrap gap-x-6 text-sm">
            {others.map((o) => (
              <li key={o.href}>
                <Link href={o.href} className="inline-flex min-h-11 items-center font-semibold text-gold-400 transition-colors hover:text-gold-500">
                  {t(`nav.${o.key}.label`)} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <DiscordInvite t={t} context="daily" />
      </div>
    </>
  );
}

export function dailyGameMeta(id: DailyGameId, locale: Locale, keywords: string[]) {
  const t = createT(locale);
  const key = GAME_KEY[id];
  return metaPage(locale, {
    title: t(`pages.seo.${key}.title`),
    description: t(`pages.seo.${key}.description`),
    path: `/${id}`,
    card: true,
    keywords,
  });
}
