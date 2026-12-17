import type { Metadata } from "next";
import Link from "@/components/link";
import { DiscordInvite } from "@/components/discord-invite";
import { LightImage } from "@/components/light-image";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { metaPage } from "@/i18n/seo";
import { communityTierList } from "@/lib/community-events/read";
import { COMMUNITY_TIERS, TIER_THRESHOLDS } from "@/lib/community-events/tier-vote";
import { heroesBySlug } from "@/lib/data";
import { usualIcon } from "@/lib/tier-list-filters";

/**
 * The community tier list: each month, the members of the official Discord
 * server name up to five "strongest" heroes per lane (the bot's vote, see
 * docs/discord-bot.md); here, the latest month's result next to the
 * official, statistics-based tier list. Rendered again within the hour.
 */
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.tierList.community.metaTitle"),
    description: t("pages.tierList.community.description"),
    path: "/tier-list/community",
  });
}

const monthName = (locale: Locale, month: string) =>
  new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`));

export default async function CommunityTierListPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = createT(locale);
  const results = await communityTierList();
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const thresholds = Object.fromEntries(TIER_THRESHOLDS.map(([tier, min]) => [tier, percent.format(min)]));

  return (
    <div className="page-wrap pb-12 pt-10">
      <p className="text-sm text-chalk-400">
        <Link href="/tier-list" className="font-semibold text-gold-400 hover:text-gold-500">
          ← {t("pages.tierList.community.official")}
        </Link>
      </p>
      <h1 className="display-caps mt-3 text-[clamp(2.25rem,1.65rem+2vw,3.25rem)] text-chalk-100">{t("pages.tierList.community.title")}</h1>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-chalk-300">{t("pages.tierList.community.lead")}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-chalk-400">
        {t("pages.tierList.community.method", { s: thresholds.S, a: thresholds.A, b: thresholds.B, c: thresholds.C })}
      </p>

      {results ? (
        <>
          <h2 className="display-caps mt-10 text-3xl text-chalk-100">
            {t("pages.tierList.community.month", { month: monthName(locale, results.month), voters: results.voters })}
          </h2>
          <div className="mt-6 space-y-10">
            {results.lanes.map((lane) => (
              <section key={lane.lane} aria-labelledby={`lane-${lane.lane}`}>
                <h3 id={`lane-${lane.lane}`} className="font-heading text-xl font-bold text-chalk-100">
                  {t(`lanes.${lane.lane}`)}
                  <span className="ml-3 text-sm font-normal text-chalk-400">{t("pages.tierList.community.laneVoters", { count: lane.voters })}</span>
                </h3>
                {lane.heroes.length === 0 ? (
                  <p className="mt-2 text-sm text-chalk-400">{t("pages.tierList.community.laneEmpty")}</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {COMMUNITY_TIERS.map((tier) => {
                      const heroes = lane.heroes.filter((h) => h.tier === tier);
                      if (!heroes.length) return null;
                      return (
                        <li key={tier} className="flex items-start gap-4">
                          <span data-tier={tier} className="crest crest-sm shrink-0">
                            {tier}
                          </span>
                          <ul className="flex flex-wrap gap-3">
                            {heroes.map((h) => {
                              const hero = heroesBySlug.get(h.slug);
                              return (
                                <li key={h.slug}>
                                  <Link href={`/heroes/${h.slug}`} className="group flex w-20 flex-col items-center text-center">
                                    <LightImage
                                      src={hero?.images.icon ?? usualIcon(h.slug)}
                                      alt=""
                                      width={56}
                                      height={56}
                                      className="rounded-full"
                                    />
                                    <span className="mt-1 text-xs font-semibold text-chalk-100 group-hover:text-gold-300">{h.name}</span>
                                    <span className="text-xs text-chalk-400">{percent.format(h.share)}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-10 max-w-3xl text-base text-chalk-300">{t("pages.tierList.community.empty")}</p>
      )}

      <DiscordInvite t={t} context="tier" text={t("pages.tierList.community.join")} className="mt-12" />
    </div>
  );
}
