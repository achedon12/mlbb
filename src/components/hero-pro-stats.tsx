import Link from "@/components/link";
import { ShortCredit } from "@/components/esports-parts";
import { percentText, PlayerLink, TeamLink } from "@/components/esports-pro";
import { LOCALE_INTL, type Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { heroesBySlug } from "@/lib/data";
import { heroInPro, META_WINDOW_DAYS, rankedPresence, tournamentBySlug } from "@/lib/esports";
import { proMatches, rate } from "@/lib/esports-players";
import { heroProUsage } from "@/lib/hero-pro";
import { listNames, percentage } from "@/lib/freshness";
import { rankingFull } from "@/lib/tier-list";

const LINES = 5;
const GAMES = 6;

/**
 * Renders nothing when the hero was never picked or banned in the covered games. Picks, bans and results
 * only: Liquipedia records no pro items, emblems or spells for Mobile Legends.
 */
export function HeroProStats({ slug, locale }: { slug: string; locale: Locale }) {
  const pro = heroInPro(slug);
  const hero = heroesBySlug.get(slug);
  if (!pro || !hero) return null;
  const t = createT(locale);
  const ranked = rankingFull.find((e) => e.hero.slug === slug);
  const usage = heroProUsage(slug, proMatches, new Set(pro.tournaments.map((x) => x.slug)));
  const record = (l: { games: number; wins: number }) =>
    `${t("pages.esports.meta.record", { wins: l.wins, losses: l.games - l.wins })} · ${percentText(locale, rate(l.wins, l.games))}`;
  const day = new Intl.DateTimeFormat(LOCALE_INTL[locale], { dateStyle: "medium", timeZone: "UTC" });
  const share = (n: number) => t("pages.esports.heroPro.share", { value: percentage(locale, (n / pro.games) * 100) });
  const tiles = [
    {
      label: t("pages.esports.heroPro.presence"),
      value: percentage(locale, pro.presence),
      detail: t("pages.esports.heroPro.rank", { rank: pro.rank, total: pro.heroesSeen }),
    },
    { label: t("pages.esports.heroPro.picks"), value: String(pro.picks), detail: share(pro.picks) },
    { label: t("pages.esports.heroPro.bans"), value: String(pro.bans), detail: share(pro.bans) },
    {
      label: t("pages.esports.heroPro.winRate"),
      value: pro.winRate === null ? "—" : percentage(locale, pro.winRate),
      detail: t("pages.esports.meta.record", { wins: pro.wins, losses: pro.losses }),
    },
    ...(ranked
      ? [
          {
            label: t("pages.esports.heroPro.ranked"),
            value: percentage(locale, ranked.winRate),
            detail: t("pages.esports.heroPro.rankedDetail", { value: percentage(locale, rankedPresence(ranked)) }),
          },
        ]
      : []),
  ];

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-heading text-lg font-bold text-chalk-100">{t("pages.esports.heroPro.title", { name: hero.name })}</h3>
        <Link href="/esports" className="text-sm font-semibold text-gold-400 transition-colors hover:text-gold-500">
          {t("pages.esports.heroPro.link")} →
        </Link>
      </div>
      <p className="mt-1 mb-4 text-sm text-chalk-500">
        {t("pages.esports.heroPro.intro", {
          games: pro.games,
          tournaments: listNames(locale, pro.tournaments.map((x) => x.shortName)),
          days: META_WINDOW_DAYS,
        })}
      </p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="bevel-sm border border-night-700/70 bg-night-900/60 p-3">
            <dt className="text-xs uppercase tracking-wide text-chalk-500">{tile.label}</dt>
            <dd className="mt-1 font-heading text-xl font-bold tabular-nums text-gold-400">{tile.value}</dd>
            <dd className="text-xs text-chalk-500">{tile.detail}</dd>
          </div>
        ))}
      </dl>
      {usage.teams.length > 0 && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h4 className="text-sm font-semibold text-chalk-100">{t("pages.esports.heroPro.teams")}</h4>
            <ol className="mt-2 space-y-1 text-sm">
              {usage.teams.slice(0, LINES).map((l) => (
                <li key={l.slug} className="flex items-baseline justify-between gap-3">
                  <TeamLink slug={l.slug} className="min-w-0 truncate text-chalk-300" />
                  <span className="shrink-0 tabular-nums text-chalk-500">{record(l)}</span>
                </li>
              ))}
            </ol>
          </div>
          {usage.players.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-chalk-100">{t("pages.esports.heroPro.players")}</h4>
              <ol className="mt-2 space-y-1 text-sm">
                {usage.players.slice(0, LINES).map((l) => (
                  <li key={l.slug} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">
                      <PlayerLink slug={l.slug} className="text-chalk-300" />{" "}
                      <span className="text-xs text-chalk-500">
                        (<TeamLink slug={l.team} />)
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums text-chalk-500">{record(l)}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
      {usage.games.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-chalk-100">{t("pages.esports.heroPro.games")}</h4>
          <ul className="mt-2 space-y-1.5 text-sm">
            {usage.games.slice(0, GAMES).map((g, i) => {
              const tournament = tournamentBySlug.get(g.tournament);
              return (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-chalk-300">
                  <span className={g.won ? "font-semibold text-emerald-400" : "font-semibold text-blood-500"}>
                    {t(g.won ? "pages.esports.heroPro.win" : "pages.esports.heroPro.loss")}
                  </span>
                  <span>
                    <TeamLink slug={g.team} className="text-chalk-100" /> {t("pages.esports.heroPro.versus")}{" "}
                    <TeamLink slug={g.opponent} />
                  </span>
                  {g.player && (
                    <span className="text-xs text-chalk-500">
                      · <PlayerLink slug={g.player} />
                    </span>
                  )}
                  <span className="text-xs text-chalk-500">
                    ·{" "}
                    {tournament ? (
                      <Link href={`/esports/${tournament.slug}#tournament-drafts`} prefetch={false} className="transition-colors hover:text-gold-400">
                        {tournament.shortName}
                      </Link>
                    ) : (
                      g.tournament
                    )}
                    {g.stage && <> · {g.stage}</>}
                    {g.date && <> · {day.format(new Date(g.date))}</>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="mt-4 text-xs leading-relaxed text-chalk-500">{t("pages.esports.heroPro.noBuilds")}</p>
      <ShortCredit t={t} tournaments={pro.tournaments} className="mt-3" />
    </section>
  );
}
