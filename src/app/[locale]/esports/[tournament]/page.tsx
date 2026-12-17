import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import {
  formatPartialDate,
  formatPrize,
  labelText,
  shortDate,
  SourceCredit,
  stageName,
  StatusBadge,
  tournamentDates,
  TournamentNav,
} from "@/components/esports-parts";
import { TeamNameLink } from "@/components/esports-pro";
import { BracketView, MatchLists, StandingTable, SwissBoard } from "@/components/esports-bracket";
import { Countdown, MatchTime } from "@/components/esports-time";
import { Card, Score, SectionTitle } from "@/components/ui";
import Image from "next/image";
import { Trophy } from "lucide-react";
import { TeamCrest, topHeroes, tournamentArt } from "@/components/esports-broadcast";
import { EditorialPoster, ENTRANCE, firstWithArt } from "@/components/editorial-poster";
import { percentText } from "@/components/esports-pro";
import { HeroTile } from "@/components/hero-tile";
import { Dex } from "@/components/mascot";
import { PageLead } from "@/components/page-lead";
import { LOCALE_HTML, LOCALE_INTL, type Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { metaPage, notFoundMetadata } from "@/i18n/seo";
import { createT, messagesPage, type T } from "@/i18n/translations";
import { heroesBySlug } from "@/lib/data";
import { shownTournament } from "@/lib/esports-live/read";
import {
  pastEditionRedirect,
  proMeta,
  tournaments,
  tournamentStatus,
  withRates,
  type BracketMatch,
  type DraftMatch,
  type Stage,
  type Status,
  type Tournament,
} from "@/lib/esports";
import {
  findMatchAt,
  isDecided,
  isMatchList,
  isPlayed,
  isSwissStage,
  stageDates,
  standingsFromMatches,
  swissRounds,
} from "@/lib/esports-view";
import { hasPlayerStats, hasTeamPage, proTeams } from "@/lib/esports-players";
import { serializeJsonLd } from "@/lib/html";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { DraftGames } from "./draft-games";
import { HeroStatsTable, type HeroStatRow } from "./hero-stats-table";
import { NotFoundPage } from "@/components/not-found-page";

type Params = { params: Promise<{ locale: Locale; tournament: string }> };

/**
 * Rendered again five minutes at most after a visit: a running tournament
 * is read again from Liquipedia every half hour on match days
 * (`src/lib/esports-live/`), and its new results show without a deployment.
 */
export const revalidate = 300;

/**
 * One tournament: standings and bracket results as the source lists them,
 * hero statistics (sortable) and the latest drafts, game by game (the
 * older matches folded, see `DraftGames`).
 */
export function generateStaticParams() {
  // The current editions only; the older ones are rendered on first
  // request, then cached (src/lib/prerender.ts).
  return tournaments.filter((t) => t.current).map((t) => ({ tournament: t.slug }));
}

const heroName = (slug: string) => heroesBySlug.get(slug)?.name ?? slug;

/** "MPL ID Season 18: …", "M7 World Championship: …", "MSC 2026: …". */
function seoTitle(t: T, turn: Tournament): string {
  if (turn.series === "mpl") {
    return t("pages.esports.seo.mplTitle", { league: turn.shortName.replace(/\s+S\d+$/, ""), n: turn.number });
  }
  if (turn.series === "m") return t("pages.esports.seo.mTitle", { n: turn.number });
  return t("pages.esports.seo.mscTitle", { year: turn.number });
}

function seoDescription(t: T, locale: Locale, turn: Tournament): string {
  const [picked] = [...turn.heroes].sort((a, b) => b.picks - a.picks);
  const [banned] = [...turn.heroes].sort((a, b) => b.bans - a.bans);
  if (turn.games > 0 && picked && banned) {
    return t("pages.esports.seo.tournamentDescription", {
      name: turn.name,
      games: turn.games,
      picked: heroName(picked.slug),
      banned: heroName(banned.slug),
    });
  }
  return t("pages.esports.seo.upcomingDescription", {
    name: turn.name,
    date: turn.startDate ? formatPartialDate(locale, turn.startDate) : "",
  });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, tournament } = await params;
  const turn = await shownTournament(tournament);
  if (!turn) return notFoundMetadata(locale);
  const t = createT(locale);
  return metaPage(locale, {
    title: seoTitle(t, turn),
    description: seoDescription(t, locale, turn),
    path: `/esports/${turn.slug}`,
    card: true,
  });
}

export default async function TournamentPage({ params }: Params) {
  const { locale, tournament } = await params;
  const turn = await shownTournament(tournament);
  if (!turn) {
    // An older edition, not covered: the index lists those that are.
    const target = pastEditionRedirect(locale, tournament);
    if (target) permanentRedirect(target);
    return <NotFoundPage />;
  }
  const t = createT(locale);
  const now = new Date();
  const status = tournamentStatus(turn, now);
  const stages = turn.stages.filter((s) => s.standings.length > 0 || s.brackets.length > 0);
  const stageIds = stages.map((s, i) => `stage-${s.key || i}${stages.findIndex((x) => x.key === s.key) === i ? "" : `-${i}`}`);
  const rows: HeroStatRow[] = turn.heroes.map((h) => {
    const r = withRates(h, turn.games);
    return {
      slug: h.slug,
      name: heroName(h.slug),
      picks: r.picks,
      bans: r.bans,
      presence: Math.round(r.presence * 10) / 10,
      wins: r.wins,
      losses: r.losses,
      winRate: r.winRate === null ? null : Math.round(r.winRate * 10) / 10,
    };
  });

  // A tournament with no draft yet (it starts today) has no hero of its own:
  // the pros' favourite stands in, as on its share image.
  const art = tournamentArt(turn)?.art ?? firstWithArt(proMeta(now).picked.map((h) => h.slug))?.art ?? null;
  const final = finalOf(turn);
  // Heroes the champion drafted, most played first: the art of its highlight.
  const championPicks = new Map<string, number>();
  for (const m of turn.drafts) {
    const side = m.teams.indexOf(turn.champion ?? "");
    if (side < 0) continue;
    for (const g of m.games) for (const slug of g.picks[side] ?? []) championPicks.set(slug, (championPicks.get(slug) ?? 0) + 1);
  }
  const championHeroes = [...championPicks].sort((x, y) => y[1] - x[1]).map(([slug]) => slug);
  const top = topHeroes(turn, 8);

  const fullDate = (d: string | null) => (d && d.length === 10 ? d : undefined);
  const subEvents = stages.flatMap((s) => {
    const d = stageDates(s);
    const name = stageName(t, s.key, s.title);
    return d && name ? [{ "@type": "SportsEvent", name: `${turn.name}: ${name}`, startDate: d.start, endDate: d.end }] : [];
  });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: turn.name,
    description: seoDescription(t, locale, turn),
    sport: "Mobile Legends: Bang Bang",
    url: `${site.url}/${locale}/esports/${turn.slug}`,
    inLanguage: LOCALE_HTML[locale],
    ...(fullDate(turn.startDate) ? { startDate: fullDate(turn.startDate) } : {}),
    ...(fullDate(turn.endDate) ? { endDate: fullDate(turn.endDate) } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    ...(turn.city || turn.country
      ? {
          location: {
            "@type": "Place",
            name: [turn.city, turn.country].filter(Boolean).join(", "),
            address: {
              "@type": "PostalAddress",
              ...(turn.city ? { addressLocality: turn.city } : {}),
              ...(turn.country ? { addressCountry: turn.country } : {}),
            },
          },
        }
      : {}),
    isBasedOn: turn.sources[0]?.url,
    // Teams with a page, among those listed for this tournament.
    competitor: proTeams
      .filter((team) => hasTeamPage(team.slug) && team.tournaments.some((x) => x.tournament === turn.slug))
      .map((team) => ({ "@type": "SportsTeam", name: team.name, url: `${site.url}/${locale}/esports/teams/${team.slug}` })),
    // Each stage, dated by its first and last listed match.
    ...(subEvents.length ? { subEvent: subEvents } : {}),
  };

  const dates = tournamentDates(t, locale, turn);
  const location = [turn.city, turn.country].filter(Boolean).join(", ");
  const patch = turn.patch && turn.endPatch && turn.endPatch !== turn.patch ? `${turn.patch} – ${turn.endPatch}` : turn.patch;
  const facts: [string, React.ReactNode][] = [
    ...(dates ? [[t("pages.esports.facts.dates"), dates] as [string, string]] : []),
    ...(turn.teamCount ? [[t("pages.esports.facts.teams"), String(turn.teamCount)] as [string, string]] : []),
    ...(location ? [[t("pages.esports.facts.location"), location] as [string, string]] : []),
    ...(patch ? [[t("pages.esports.facts.patch"), patch] as [string, string]] : []),
    ...(turn.champion ? [[t("pages.esports.facts.champion"), turn.champion] as [string, string]] : []),
    ...(turn.games ? [[t("pages.esports.facts.games"), String(turn.games)] as [string, string]] : []),
  ];

  return (
    <ExtendMessages messages={messagesPage(locale, ["pages.esportsUI"])}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <EditorialPoster
        art={art}
        crumbs={[
          { name: t("pages.esports.title"), href: "/esports" },
          {
            name: turn.shortName,
            siblings: tournaments.map((x) => ({ name: x.shortName, href: `/esports/${x.slug}` })),
          },
        ]}
        aside={
          turn.prizePool ? (
            <p className="lg:text-right">
              <Score value={formatPrize(locale, turn.prizePool)} className="text-[clamp(3rem,2rem+3vw,5.5rem)]" />
              <span className="mt-2 block text-sm text-chalk-300">{t("pages.esports.facts.prize")}</span>
            </p>
          ) : undefined
        }
      >
        <StatusBadge status={status} t={t} />
        <h1 className="affiche-name display-caps mt-3 max-w-5xl text-balance text-[clamp(3rem,1.6rem+5vw,7rem)] text-chalk-100">
          {turn.name}
        </h1>
        <div aria-hidden className="eclat mt-4 h-[3px] w-24" />
        <PageLead
          lead={
            turn.games > 0
              ? t("pages.esports.tournament.intro", { name: turn.name, games: turn.games })
              : status === "upcoming"
                ? t("pages.esports.tournament.introUpcoming", { name: turn.name })
                : t("pages.esports.tournament.introStarted", { name: turn.name })
          }
        />
        {/* The scoreboard: each fact as a figure in the display face. */}
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-chalk-400">{label}</dt>
              <dd className="display-caps mt-1 text-2xl text-chalk-100 sm:text-3xl">{value}</dd>
            </div>
          ))}
        </dl>
        {status !== "finished" && turn.nextMatch && <NextMatch turn={turn} t={t} locale={locale} />}
        {hasPlayerStats(turn.slug) && <TournamentNav t={t} turn={turn} active="overview" />}
      </EditorialPoster>

      <StageNav
        t={t}
        items={[
          ...stages.map((stage, i) => ({ href: `#${stageIds[i]}`, name: stageName(t, stage.key, stage.title) || turn.shortName, status: stageStatus(stage, now) })),
          ...(rows.length > 0 ? [{ href: "#tournament-heroes", name: t("pages.esports.heroes.title"), status: null }] : []),
          ...(turn.drafts.length > 0 ? [{ href: "#tournament-drafts", name: t("pages.esports.drafts.title"), status: null }] : []),
        ]}
      />

      <div className={cn("page-wrap space-y-16 py-10 sm:space-y-20 sm:py-14", ENTRANCE)}>
        {turn.champion && (
          <ChampionBlock champion={turn.champion} final={final} t={t} heroes={championHeroes} />
        )}

        {stages.length === 0 && (
          <div className="flex items-end gap-4">
            <Dex pose="surpris" height={130} />
            <p className="dex-bubble mb-6 max-w-xl text-chalk-200">{t("pages.esports.empty")}</p>
          </div>
        )}

        {stages.map((stage, i) => (
          <StageSection
            key={stage.page}
            id={stageIds[i]}
            stage={stage}
            turn={turn}
            t={t}
            locale={locale}
            now={now}
            crowns={i === stages.length - 1}
          />
        ))}

        {rows.length > 0 && (
          <section id="tournament-heroes" className="scroll-mt-32">
            <SectionTitle lead={t("pages.esports.heroes.intro", { games: turn.games })}>
              {t("pages.esports.heroes.title")}
            </SectionTitle>
            <ol className="mb-8 grid grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
              {top.map((h, i) => {
                const hero = heroesBySlug.get(h.slug)!;
                const presence = withRates(h, turn.games).presence;
                return (
                  <li key={h.slug} className={cn(i >= 4 && "max-sm:hidden")}>
                    <HeroTile
                      href={`/heroes/${h.slug}`}
                      name={hero.name}
                      portrait={hero.images.portrait ?? hero.images.icon}
                      figure={percentText(locale, presence)}
                      label={t("pages.esports.meta.presence", { value: percentText(locale, presence) })}
                      rank={i + 1}
                      sizes="(min-width: 640px) 11vw, 23vw"
                    />
                  </li>
                );
              })}
            </ol>
            <HeroStatsTable rows={rows} name={turn.name} />
          </section>
        )}

        {turn.drafts.length > 0 && (
          <section id="tournament-drafts" className="scroll-mt-32">
            <SectionTitle lead={t("pages.esports.drafts.intro", { n: turn.drafts.length })}>
              {t("pages.esports.drafts.title")}
            </SectionTitle>
            <ol className="grid gap-4 lg:grid-cols-2">
              {turn.drafts.map((m, i) => (
                <li key={`${m.date}-${m.teams.join("-")}`}>
                  <DraftCard match={m} open={i < OPEN_DRAFTS} turn={turn} t={t} locale={locale} />
                </li>
              ))}
            </ol>
          </section>
        )}

        <SourceCredit t={t} locale={locale} sources={turn.sources} />
      </div>
    </ExtendMessages>
  );
}

// ─────────────────────────────────────────────────────────────
// Stages
// ─────────────────────────────────────────────────────────────

const stageMatches = (stage: Stage) => stage.brackets.flatMap((b) => b.rounds.flatMap((r) => r.matches));

/** Over when every match has a winner, upcoming before the first one, live in between. */
function stageStatus(stage: Stage, now: Date): Status | null {
  const matches = stageMatches(stage);
  if (matches.length === 0) return null;
  if (matches.every(isDecided)) return "finished";
  const first = stageDates(stage)?.start;
  if (!matches.some(isPlayed) && first && new Date(first) > now) return "upcoming";
  return "live";
}

/**
 * The tournament's stages (and the sections under them) as a strip of
 * anchors that stays under the site header: Wildcard, Swiss stage,
 * Knockout… one tap away on a long page.
 */
function StageNav({ t, items }: { t: T; items: { href: string; name: string; status: Status | null }[] }) {
  if (items.length < 2) return null;
  return (
    <nav
      aria-label={t("pages.esports.view.stagesNav")}
      className="sticky top-16 z-30 border-b border-night-800 bg-night-950/95 backdrop-blur-sm"
    >
      <ul className="page-wrap flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <a
              href={item.href}
              className="flex min-h-12 items-center gap-2 whitespace-nowrap px-3 font-heading text-sm font-bold uppercase text-chalk-300 transition-colors hover:text-gold-400"
            >
              {item.status === "live" && <span aria-hidden className="size-1.5 rounded-full bg-blood-400 motion-safe:animate-pulse" />}
              {item.name}
              {item.status && <span className="sr-only">({t(`pages.esports.status.${item.status}`)})</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** "17 Dec – 20 Dec": the span of a stage, from its listed matches (UTC days). */
function stageSpan(locale: Locale, stage: Stage): string | null {
  const d = stageDates(stage);
  if (!d) return null;
  const day = (iso: string) =>
    new Intl.DateTimeFormat(LOCALE_INTL[locale], { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
  const [start, end] = [day(d.start), day(d.end)];
  return start === end ? start : `${start} – ${end}`;
}

/**
 * One stage, laid out by its format: a Swiss stage as its standings and its
 * rounds by record; a group stage or a regular season as standings beside
 * the match lists (weeks, groups); an elimination stage as its bracket.
 * Standings the source gives are shown as they are; a stage listed match by
 * match without a table gets one recomputed from its results.
 */
function StageSection({
  id,
  stage,
  turn,
  t,
  locale,
  now,
  crowns,
}: {
  id: string;
  stage: Stage;
  turn: Tournament;
  t: T;
  locale: Locale;
  now: Date;
  crowns: boolean;
}) {
  const name = stageName(t, stage.key, stage.title) || turn.shortName;
  const status = stageStatus(stage, now);
  const span = stageSpan(locale, stage);
  const lists = stage.brackets.filter(isMatchList);
  const trees = stage.brackets.filter((b) => !isMatchList(b));
  const swiss = isSwissStage(stage) ? swissRounds(lists) : null;
  const swissShown = swiss !== null && swiss.rounds.length > 0;
  const plainLists = swissShown ? [] : lists;

  const sameAsStage = (title: string | null) => (title ?? "").toLowerCase() === (stage.title ?? "").toLowerCase();
  const tables: { standing: Stage["standings"][number]; caption: string; heading: string | null }[] = stage.standings.length
    ? stage.standings.map((s) => {
        // A table titled like its stage ("Regular Season") would repeat the heading, untranslated.
        const own = s.title && sameAsStage(s.title) && !s.label ? null : labelText(t, s.label, s.title);
        return { standing: s, caption: own ?? name, heading: own };
      })
    : [];
  if (!tables.length) {
    const groups = plainLists.length > 1 && plainLists.every((b) => b.label?.kind === "group") ? plainLists : null;
    const sets = swissShown
      ? [{ matches: lists.flatMap((b) => b.rounds.flatMap((r) => r.matches)), heading: null as string | null }]
      : groups
        ? groups.map((b) => ({ matches: b.rounds.flatMap((r) => r.matches), heading: labelText(t, b.label, b.title) }))
        : plainLists.length
          ? [{ matches: plainLists.flatMap((b) => b.rounds.flatMap((r) => r.matches)), heading: null }]
          : [];
    for (const set of sets) {
      const rows = standingsFromMatches(set.matches, swissShown ? swiss!.target : null);
      if (rows.length < 2) continue;
      tables.push({ standing: { title: null, label: null, kind: swissShown ? "swiss" : "league", rows }, caption: set.heading ?? name, heading: set.heading });
    }
  }
  const computed = tables.length > 0 && stage.standings.length === 0;
  const beside = tables.length === 1 && plainLists.length > 0;

  const tablesBlock = tables.length > 0 && (
    <div>
      <h3 className="mb-4 type-subtitle text-chalk-100">{t("pages.esports.view.standings")}</h3>
      <div className={cn("grid gap-6", tables.length > 1 ? "lg:grid-cols-2" : !beside && "max-w-3xl")}>
        {tables.map((x, i) => (
          <StandingTable key={i} standing={x.standing} caption={x.caption} heading={x.heading} t={t} champion={turn.champion} />
        ))}
      </div>
      <p className="mt-3 max-w-3xl text-xs leading-relaxed text-chalk-500">
        {t("pages.esports.standings.rating")}
        {!computed && <> {t("pages.esports.zones.rating")}</>}
      </p>
    </div>
  );
  const listsBlock = plainLists.length > 0 && (
    <div className="min-w-0">
      <h3 className="mb-4 type-subtitle text-chalk-100">{t("pages.esports.view.matches")}</h3>
      <MatchLists
        lists={plainLists}
        t={t}
        locale={locale}
        champion={turn.champion}
        now={now}
        label={t("pages.esports.view.listPicker", { title: name })}
        wide={!beside}
      />
    </div>
  );

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32">
      <SectionTitle id={`${id}-title`}>{name}</SectionTitle>
      {(status || span) && (
        <p className="-mt-2 mb-6 flex flex-wrap items-center gap-3 text-sm text-chalk-400 sm:-mt-4 sm:mb-8">
          {status && <StatusBadge status={status} t={t} />}
          {span && <span>{span}</span>}
        </p>
      )}
      <div className="space-y-10">
        {beside ? (
          <div className="grid gap-10 xl:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
            {tablesBlock}
            {listsBlock}
          </div>
        ) : (
          <>
            {tablesBlock}
            {listsBlock}
          </>
        )}
        {swissShown && (
          <div>
            <h3 className="mb-2 type-subtitle text-chalk-100">{t("pages.esports.view.swissRounds")}</h3>
            {swiss!.target && (
              <p className="mb-5 max-w-3xl text-sm text-chalk-400">{t("pages.esports.view.swissRule", { n: swiss!.target })}</p>
            )}
            <SwissBoard rounds={swiss!.rounds} t={t} locale={locale} champion={turn.champion} now={now} />
          </div>
        )}
        {trees.map((b, i) => {
          const own = labelText(t, b.label, b.title);
          // Two untitled brackets in a stage (a qualifier, then the finals) are numbered.
          const heading = own ?? (trees.length > 1 ? `${t("pages.esports.view.bracket")} ${i + 1}` : t("pages.esports.view.bracket"));
          return (
            <div key={i}>
              <h3 className="mb-4 type-subtitle text-chalk-100">{heading}</h3>
              <BracketView
                bracket={b}
                t={t}
                locale={locale}
                champion={turn.champion}
                crowns={crowns && i === trees.length - 1}
                now={now}
                title={own ?? (trees.length > 1 ? `${name}, ${heading}` : name)}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * The next match, in the header while the tournament runs: who plays (or
 * "to be decided"), when in the visitor's time and how long until it starts.
 */
function NextMatch({ turn, t, locale }: { turn: Tournament; t: T; locale: Locale }) {
  const found = findMatchAt(turn.stages, turn.nextMatch);
  const m = found?.match;
  const team = (i: 0 | 1) => m?.teams[i] ?? null;
  return (
    <div className="bevel mt-8 max-w-2xl bg-night-900/85 p-4 sm:p-5">
      <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-semibold uppercase tracking-wide">
        <span className="text-gold-400">{t("pages.esports.view.nextMatch")}</span>
        {found && <span className="text-chalk-400">{stageName(t, found.stage.key, found.stage.title)}</span>}
      </p>
      {m && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 font-heading text-xl font-bold text-chalk-100 sm:text-2xl">
          {[0, 1].map((i) => {
            const name = team(i as 0 | 1);
            return (
              <span key={i} className="flex min-w-0 items-center gap-2">
                {i === 1 && <span className="font-body text-sm font-semibold uppercase text-chalk-500">{t("pages.esports.view.vs")}</span>}
                {name ? <TeamCrest name={name} size="sm" /> : null}
                {name ? <TeamNameLink name={name} /> : <span className="italic text-chalk-400">{t("pages.esports.match.tbd")}</span>}
              </span>
            );
          })}
        </p>
      )}
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-chalk-300">
        <MatchTime iso={turn.nextMatch!} locale={locale} weekday />
        <span className="font-semibold text-gold-300">
          <Countdown
            iso={turn.nextMatch!}
            locale={locale}
            labels={{ in: t("pages.esports.view.startsIn", { time: "{time}" }), started: t("pages.esports.view.started") }}
          />
        </span>
      </p>
    </div>
  );
}

/** Matches whose games are drawn on the server (the latest); the older ones open on demand. */
const OPEN_DRAFTS = 1;

function DraftCard({
  match: m,
  open,
  turn,
  t,
  locale,
}: {
  match: DraftMatch;
  open: boolean;
  turn: Tournament;
  t: T;
  locale: Locale;
}) {
  const stage = turn.stages.find((s) => s.title === m.stage);
  const names = Object.fromEntries(
    [...new Set(m.games.flatMap((g) => [...g.picks.flat(), ...g.bans.flat()]))]
      .filter((slug) => heroesBySlug.has(slug))
      .map((slug) => [slug, heroName(slug)]),
  );
  return (
    <Card className="h-full p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 font-heading text-lg font-bold text-chalk-100">
          <TeamCrest name={m.teams[0]} size="sm" />
          <TeamNameLink name={m.teams[0]} />{" "}
          <span className="score text-3xl">{m.score ? `${m.score[0]}–${m.score[1]}` : "–"}</span>{" "}
          <TeamNameLink name={m.teams[1]} />
          <TeamCrest name={m.teams[1]} size="sm" />
        </h3>
        <p className="text-xs text-chalk-500">
          <time dateTime={m.date}>{shortDate(locale, m.date)}</time>
          {stage && <> · {stageName(t, stage.key, stage.title)}</>}
        </p>
      </div>
      <DraftGames
        teams={m.teams}
        games={m.games.map((g, i) => ({
          caption: [t("pages.esports.drafts.game", { n: i + 1 }), g.duration].filter(Boolean).join(" · "),
          won: t("pages.esports.drafts.won", { team: m.teams[g.winner - 1] }),
          winner: g.winner,
          team1Side: g.team1Side,
          picks: g.picks,
          bans: g.bans,
        }))}
        names={names}
        labels={{
          picks: t("pages.esports.drafts.picks"),
          bans: t("pages.esports.drafts.bans"),
          blue: t("pages.esports.drafts.blue"),
          red: t("pages.esports.drafts.red"),
          show: t("pages.esports.drafts.showGames", { n: m.games.length }),
          hide: t("pages.esports.drafts.hideGames"),
        }}
        open={open}
      />
    </Card>
  );
}

/** The champion's last won match of the last stage: the grand final. */
function finalOf(turn: Tournament): BracketMatch | null {
  if (!turn.champion) return null;
  for (const stage of [...turn.stages].reverse()) {
    for (const bracket of [...stage.brackets].reverse()) {
      for (const round of [...bracket.rounds].reverse()) {
        for (const m of [...round.matches].reverse()) {
          if (m.winner && m.teams[m.winner - 1] === turn.champion) return m;
        }
      }
    }
  }
  return null;
}

/**
 * The champion's highlight: a gold crest, the team's name set huge and the
 * grand final's score, the champion's side in gold. Behind it, the art of
 * the hero the champion drafted most in the final's games when the drafts
 * cover them.
 */
function ChampionBlock({
  champion,
  final,
  t,
  heroes,
}: {
  champion: string;
  final: BracketMatch | null;
  t: T;
  heroes: string[];
}) {
  const art = firstWithArt(heroes)?.art ?? null;
  const side = final ? (final.teams[0] === champion ? 0 : 1) : 0;
  return (
    <section aria-labelledby="tournament-champion" className={`bevel-lg relative isolate overflow-hidden bg-night-900${art ? " scheme-dark" : ""}`}>
      {art && (
        <span aria-hidden className="absolute inset-y-0 right-0 -z-10 w-full sm:w-3/5">
          <Image src={art} alt="" fill sizes="(min-width: 640px) 60vw, 100vw" className="object-cover object-[50%_25%] opacity-70" />
          <span className="absolute inset-0 bg-linear-to-r from-night-900 via-night-900/70 to-transparent" />
          <span className="absolute inset-0 bg-linear-to-t from-night-900 to-transparent sm:hidden" />
        </span>
      )}
      <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-10 lg:p-12">
        <TeamCrest name={champion} size="xl" champion />
        <div className="min-w-0">
          <h2 id="tournament-champion" className="flex items-center gap-2 font-heading text-lg font-bold uppercase text-gold-400">
            <Trophy size={18} aria-hidden />
            {t("pages.esports.facts.champion")}
          </h2>
          <p className="display-caps mt-2 break-words text-[clamp(3rem,1.8rem+4.5vw,6.5rem)] text-chalk-100">
            <TeamNameLink name={champion} className="hover:text-gold-300" />
          </p>
          {final && final.score && (
            <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="score text-6xl">
                {final.score[side]}
                <span className="text-chalk-500">–</span>
                <span className="score-outline">{final.score[1 - side]}</span>
              </span>
              <span className="font-heading text-lg font-bold uppercase text-chalk-300">
                {t("pages.esports.pro.vs", { team: final.teams[1 - side] ?? "" })}
              </span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
