import type { Metadata } from "next";
import Link from "@/components/link";
import { AuthorNote } from "@/components/author-note";
import { DiscordInvite } from "@/components/discord-invite";
import type { Crumb } from "@/components/breadcrumb";
import { freshnessFacts } from "@/components/freshness";
import { PageSourcesBlock } from "@/components/page-sources";
import { GuideLink } from "@/components/guide";
import { guideOfLane } from "@/lib/guides";
import { ActionLink, BadgeTier } from "@/components/ui";
import { HeroTile } from "@/components/hero-tile";
import { ShareImageButton } from "@/components/share-image-button";
import { LightImage } from "@/components/light-image";
import { MetaPoster, artOf } from "@/components/meta/meta-poster";
import { MethodFold } from "@/components/meta/method-fold";
import { PosterHero } from "@/components/meta/poster-hero";
import { usualPortrait } from "@/components/meta/portraits";
import { cn } from "@/lib/utils";
import { trendsOf } from "@/lib/evolution";
import {
  pathFilter,
  pathRole,
  filterRanking,
  FILTERS_LANE,
  FILTERS_ROLE,
  usualIcon,
  usualItemImage,
  type FilterTier,
} from "@/lib/tier-list-filters";
import { longDate, dateMeasure, listNames, monthYear, patchCurrent, percentage } from "@/lib/freshness";
import { serializeJsonLd } from "@/lib/html";
import { faqPageData } from "@/lib/structured-data";
import { leaderOf, leadersOf, rankingOfRank, ORDER_TIERS, RANKS_CLASSES, type RankedEntry } from "@/lib/tier-list";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { describeGap, isNotable, THRESHOLD_NOTABLE, variationWeek } from "@/lib/trends";
import type { Tier } from "@/lib/types";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { fitTitle, heroListData, metaPage } from "@/i18n/seo";
import { buildsPlayed, counters, heroesBySlug, itemsFor, tierNotes as tierNotesOf } from "@/lib/data";
import { imageLane, imageRank, imageRole } from "@/lib/emblems";
import { visualItem } from "@/lib/build-visuals";
import { ScrollDepth } from "@/components/scroll-depth";
import {
  ANSWER_COUNT,
  coreItemsFor,
  countersFor,
  moversFor,
  patchChangesFor,
} from "@/lib/tier-list-extras";
import type { RowTier } from "./tier-lines";
import { TierFold } from "./tier-fold";
import { TierRows, type TierRow } from "./tier-rows";
import { TierTiles } from "./tier-tiles";
import { PeekProvider, type LabelsPeek, type PeekDict } from "./tier-peek";
import { TierTrack } from "./tier-track";
import { AlsoSee, PatchChanges, ShortAnswer, type ListNext, type PickNext } from "./tier-extras";
import { SupportCard } from "@/components/support-links";

const FACES = 5;
/** "S+" is not a valid id fragment. */
const tierId = (tier: Tier) => tier.replace("+", "-plus").toLowerCase();

const rankPath = (rank: MeasuredRank) => (rank === "all" ? "/tier-list" : `/tier-list/${rank}`);
const pagePath = (rank: MeasuredRank, filter: FilterTier | null) => (filter ? pathFilter(filter) : rankPath(rank));

/** Heroes unfolded on arrival: at most two tiers, within about four phone screens. */
const BUDGET_OPEN = 32;
const TIERS_OPEN = 2;

function tiersOpen(counts: Map<Tier, number>): Set<Tier> {
  const open = new Set<Tier>();
  let shown = 0;
  for (const tier of ORDER_TIERS) {
    const n = counts.get(tier) ?? 0;
    if (n === 0) continue;
    if (open.size > 0 && (open.size >= TIERS_OPEN || shown + n > BUDGET_OPEN)) break;
    open.add(tier);
    shown += n;
  }
  return open;
}

const rankingOf = (rank: MeasuredRank, filter: FilterTier | null) => filterRanking(rankingOfRank(rank), filter);

const nameFilter = (t: T, f: FilterTier) => (f.type === "lane" ? t(`lanes.${f.value}`) : t(`roles.${f.value}`));

function markersFilter(t: T, f: FilterTier): Record<string, string> {
  return f.type === "lane"
    ? { lane: t(`pages.tierList.laneSeo.${f.value}`) }
    : { role: t(`roles.${f.value}`), plural: t(`pages.tierList.rolePlural.${f.value}`) };
}

export function metaTierList(locale: Locale, rank: MeasuredRank, filter: FilterTier | null = null): Metadata {
  const t = createT(locale);
  const markers = { month: monthYear(locale), v: patchCurrent.version, rank: t(`measuredRanks.${rank}`) };
  const title = filter
    ? t(filter.type === "lane" ? "pages.seo.tierLane.title" : "pages.seo.tierRole.title", {
        ...markers,
        ...markersFilter(t, filter),
      })
    : rank === "all"
      ? t("pages.seo.tierList.title", markers)
      : fitTitle(t("pages.seo.tierList.titleRank", markers));
  return metaPage(locale, {
    title,
    description: descriptionTierList(locale, rank, filter),
    share: rank === "all" && !filter ? t("pages.tierList.ogDescription") : undefined,
    path: pagePath(rank, filter),
    card: !filter,
  });
}

function descriptionTierList(locale: Locale, rank: MeasuredRank, filter: FilterTier | null): string {
  const t = createT(locale);
  const ranking = rankingOf(rank, filter);
  const nameRank = t(`measuredRanks.${rank}`);
  const first = leaderOf(ranking);
  if (!first) {
    if (filter) return leadFilter(t, filter, 0);
    return rank === "all"
      ? t("pages.tierList.metaDescription")
      : t("pages.tierList.metaDescriptionRank", { rank: nameRank });
  }
  const values = {
    top: listNames(locale, leadersOf(ranking, 3).map((e) => e.hero.name)),
    first: first.hero.name,
    winRate: percentage(locale, first.winRate),
    n: ranking.length,
    date: longDate(locale),
    v: patchCurrent.version,
    rank: nameRank,
  };
  if (filter) {
    return t(filter.type === "lane" ? "pages.seo.tierLane.description" : "pages.seo.tierRole.description", {
      ...values,
      ...markersFilter(t, filter),
    });
  }
  return rank === "all"
    ? t("pages.seo.tierList.description", values)
    : t("pages.seo.tierList.descriptionRank", values);
}

function leadFilter(t: T, f: FilterTier, n: number): string {
  return t(f.type === "lane" ? "pages.tierList.leadLane" : "pages.tierList.leadRole", {
    ...markersFilter(t, f),
    n,
  });
}

export function TierList({
  locale,
  rank,
  filter = null,
}: {
  locale: Locale;
  rank: MeasuredRank;
  filter?: FilterTier | null;
}) {
  const t = createT(locale);
  const notes = tierNotesOf(locale);
  const ranking = rankingOf(rank, filter);
  const nameRank = t(`measuredRanks.${rank}`);
  const path = pagePath(rank, filter);
  const title = filter
    ? t(filter.type === "lane" ? "pages.tierList.titleLane" : "pages.tierList.titleRole", markersFilter(t, filter))
    : rank === "all"
      ? t("pages.tierList.title")
      : t("pages.tierList.titleRank", { rank: nameRank });
  const lead = filter
    ? leadFilter(t, filter, ranking.length)
    : rank === "all"
      ? t("pages.tierList.lead")
      : t("pages.tierList.leadRank", { rank: nameRank });
  const percent = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const rate = (v: number) => `${percent.format(v)} %`;

  const trend = (slug: string) => {
    const v = variationWeek(trendsOf(slug)[rank]);
    if (!isNotable(v)) return null;
    return {
      rise: v.gap > 0,
      text: percent.format(Math.abs(v.gap)),
      description: describeGap(t, locale, v.gap, v.days),
    };
  };

  const lane = filter?.type === "lane" ? filter.value : null;
  const known = (slug: string) => heroesBySlug.has(slug);
  const countersOf = (slug: string) => countersFor(counters[slug], rank, known);
  const imagesItems = new Map<string, string | null>();
  const itemsOf = (e: RankedEntry) =>
    coreItemsFor(buildsPlayed[e.hero.slug], e.hero.lanes, lane, rank).flatMap((name) => {
      const v = visualItem(name);
      if (!v.slug) return [];
      imagesItems.set(v.slug, v.image);
      return [{ slug: v.slug, image: v.image }];
    });
  const namesItems = new Map(itemsFor(locale).map((o) => [o.slug, o.name]));
  const nameItem = (slug: string) => namesItems.get(slug) ?? slug;

  const row = (e: RankedEntry): RowTier => {
    const evolution = trend(e.hero.slug);
    const note = notes[e.hero.slug] ?? e.comment;
    const icon = e.hero.images.icon ?? e.hero.images.portrait;
    const c = countersOf(e.hero.slug);
    const i = itemsOf(e).map((o) => o.slug);
    return {
      slug: e.hero.slug,
      name: e.hero.name,
      ...(icon === usualIcon(e.hero.slug) ? {} : { icon }),
      ...(e.hero.images.portrait === usualPortrait(e.hero.slug) ? {} : { portrait: e.hero.images.portrait ?? null }),
      lanes: e.hero.lanes.map((l) => t(`lanes.${l}`)).join(" · ") || "—",
      win: rate(e.winRate),
      ban: rate(e.banRate),
      pick: rate(e.pickRate),
      ...(evolution ? { trend: evolution } : {}),
      ...(e.lowSample ? { weak: true } : {}),
      ...(note ? { note } : {}),
      ...(c.length > 0 || i.length > 0 ? { peek: { c, i } } : {}),
    };
  };
  const labels = {
    win: t("pages.tierList.win"),
    ban: t("pages.tierList.ban"),
    pick: t("pages.tierList.pick"),
    tooFew: t("pages.tierList.tooFew"),
  };
  const peekLabels: LabelsPeek = {
    open: t("pages.tierList.peek.open"),
    close: t("pages.tierList.peek.close"),
    counters: t("pages.tierList.peek.counters"),
    items: t("pages.tierList.peek.items"),
    full: t("pages.tierList.peek.full"),
    win: labels.win,
    ban: labels.ban,
    pick: labels.pick,
  };
  const byTier = new Map<Tier, RankedEntry[]>();
  for (const e of ranking) byTier.set(e.tier, [...(byTier.get(e.tier) ?? []), e]);
  const rowsByTier = new Map([...byTier].map(([tier, entries]) => [tier, entries.map(row)]));

  // One dictionary for the whole page: the same counters and items recur from tier to tier.
  const dict: PeekDict = { heroes: {}, items: {} };
  for (const r of [...rowsByTier.values()].flat()) {
    for (const s of r.peek?.c ?? []) {
      const h = heroesBySlug.get(s);
      const icon = h?.images.icon ?? h?.images.portrait ?? null;
      dict.heroes[s] = { name: h?.name ?? s, ...(icon === usualIcon(s) ? {} : { icon }) };
    }
    for (const s of r.peek?.i ?? []) {
      const image = imagesItems.get(s) ?? null;
      dict.items[s] = { name: nameItem(s), ...(image === usualItemImage(s) ? {} : { image }) };
    }
  }
  const open = tiersOpen(new Map([...byTier].map(([tier, list]) => [tier, list.length])));

  const structuredData = heroListData(locale, {
    name: title,
    description: descriptionTierList(locale, rank, filter),
    path,
    heroes: ranking.map((e) => ({ name: e.hero.name, slug: e.hero.slug })),
    changed: dateMeasure,
    ranked: true,
  });

  const crumbs: Crumb[] | undefined = filter
    ? [
        { name: t("pages.tierList.title"), href: "/tier-list" },
        {
          name: nameFilter(t, filter),
          siblings: (filter.type === "lane" ? FILTERS_LANE : FILTERS_ROLE).map((f) => ({
            name: nameFilter(t, f),
            href: pathFilter(f),
          })),
        },
      ]
    : rank === "all"
      ? undefined
      : [
          { name: t("pages.tierList.title"), href: "/tier-list" },
          {
            name: nameRank,
            siblings: RANKS_CLASSES.map((r) => ({ name: t(`measuredRanks.${r}`), href: rankPath(r) })),
          },
        ];

  const sameFilter = (f: FilterTier) => filter?.type === f.type && filter.value === f.value;
  const tierRows: TierRow[] = [
    {
      label: t("pages.tierList.byRank"),
      links: RANKS_CLASSES.map((r) => ({
        href: rankPath(r),
        name: t(`measuredRanks.${r}`),
        active: !filter && r === rank,
        ...(imageRank(r) ? { emblem: imageRank(r)! } : {}),
      })),
    },
    {
      label: t("pages.tierList.byLane"),
      links: FILTERS_LANE.map((f) => ({
        href: pathFilter(f),
        name: nameFilter(t, f),
        active: sameFilter(f),
        ...(imageLane(f.value) ? { emblem: imageLane(f.value)! } : {}),
      })),
    },
    {
      label: t("pages.tierList.byRole"),
      links: FILTERS_ROLE.map((f) => ({
        href: pathFilter(f),
        name: nameFilter(t, f),
        active: sameFilter(f),
        ...(imageRole(f.value) ? { emblem: imageRole(f.value)! } : {}),
      })),
    },
  ];

  // Only reliably measured heroes: a striking rate over a handful of games does not make the poster.
  const [first, ...podium] = leadersOf(ranking, 3);
  const portraitOf = (e: RankedEntry) => e.hero.images.portrait ?? e.hero.images.icon;
  const feature = first && (
    <PosterHero
      href={`/heroes/${first.hero.slug}`}
      kicker={t("pages.tierList.poster.kicker")}
      name={first.hero.name}
      tier={first.tier}
      figure={percent.format(first.winRate)}
      caption={t("pages.heroDetail.stat.winRate")}
      second={{ value: percent.format(first.banRate), caption: t("pages.heroDetail.stat.banRate") }}
      label={t("pages.tierList.poster.label", {
        name: first.hero.name,
        tier: first.tier,
        win: rate(first.winRate),
        ban: rate(first.banRate),
      })}
    >
      {podium.length > 0 && (
        <ol start={2} className="mt-6 flex gap-2 max-sm:hidden sm:gap-3">
          {podium.map((e, i) => (
            <li key={e.hero.slug} className="w-[6.5rem] sm:w-28">
              <HeroTile
                href={`/heroes/${e.hero.slug}`}
                name={e.hero.name}
                portrait={portraitOf(e)}
                rank={i + 2}
                figure={percent.format(e.winRate)}
                label={t("home.winRate", { value: rate(e.winRate) })}
                sizes="7rem"
              />
            </li>
          ))}
        </ol>
      )}
    </PosterHero>
  );

  const offsets = new Map<Tier, number>();
  let before = 0;
  for (const tier of ORDER_TIERS) {
    offsets.set(tier, before);
    before += byTier.get(tier)?.length ?? 0;
  }

  const markers = filter ? markersFilter(t, filter) : { rank: nameRank };
  const kind = filter ? (filter.type === "lane" ? "Lane" : "Role") : rank === "all" ? "All" : "Rank";
  const answer = first && {
    question: t(`pages.tierList.answer.question${kind}`, markers),
    answer: t(`pages.tierList.answer.answer${kind}`, {
      ...markers,
      top: listNames(locale, leadersOf(ranking, ANSWER_COUNT).map((e) => e.hero.name)),
    }),
    detail: t("pages.tierList.answer.detail", {
      first: first.hero.name,
      tier: first.tier,
      winRate: rate(first.winRate),
      banRate: rate(first.banRate),
      n: ranking.length,
      v: patchCurrent.version,
      date: longDate(locale),
    }),
  };
  const faqData = answer
    ? faqPageData(locale, {
        path,
        items: [{ question: answer.question, answer: `${answer.answer} ${answer.detail}` }],
        changed: dateMeasure,
      })
    : null;

  const slugs = ranking.map((e) => e.hero.slug);
  const movers = moversFor(slugs, (slug) => trendsOf(slug)[rank]);
  const changes = patchChangesFor(patchCurrent?.adjustments, slugs);

  const picks: PickNext[] = leadersOf(ranking, 3).map((e) => ({
    slug: e.hero.slug,
    counters: countersOf(e.hero.slug),
    items: itemsOf(e).map((o) => ({ ...o, name: nameItem(o.slug) })),
  }));
  const listNext = (f: FilterTier): ListNext => {
    const emblem = f.type === "lane" ? imageLane(f.value) : imageRole(f.value);
    const top = leaderOf(filterRanking(rankingOfRank("all"), f))?.hero.slug;
    return { href: pathFilter(f), name: nameFilter(t, f), ...(emblem ? { emblem } : {}), ...(top ? { top } : {}) };
  };
  const listsOrder = filter?.type === "role" ? [...FILTERS_ROLE, ...FILTERS_LANE] : [...FILTERS_LANE, ...FILTERS_ROLE];
  const lists = listsOrder.filter((f) => !sameFilter(f)).map(listNext);
  const titleNext = filter
    ? filter.type === "lane"
      ? t("pages.tierList.next.titleLane", { lane: t(`lanes.${filter.value}`) })
      : t("pages.tierList.next.titleRole", { role: t(`roles.${filter.value}`) })
    : t("pages.tierList.next.titleAll");
  const guide = filter?.type === "lane" ? guideOfLane(filter.value, locale) : undefined;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqData) }} />}
      <MetaPoster
        title={patchCurrent ? t("pages.tierList.headingPatch", { title, v: patchCurrent.version }) : title}
        lead={lead}
        crumbs={crumbs}
        facts={freshnessFacts(locale, t("pages.freshness.heroesRanked", { n: ranking.length }))}
        art={first ? artOf(first.hero.slug) : null}
        portrait={first?.hero.images.portrait ?? null}
        feature={feature}
        actions={
          <>
            <ActionLink href={rank === "all" ? "/statistics" : `/statistics/${rank}`}>
              {t("pages.statistics.fromTierListLink")}
            </ActionLink>
            <ActionLink href="/tier-list/community">{t("pages.tierList.community.tab")}</ActionLink>
            {!filter && ranking.length > 0 && (
              <ShareImageButton card={{ kind: "tier-list", rank }} name="Tier list" className="w-full" />
            )}
          </>
        }
      />

      <ScrollDepth category="Tier list" name={path} />
      <TierTrack>
      <div className="page-wrap pb-12 pt-6">
        {answer && <ShortAnswer {...answer} />}
        {rank === "all" && !filter && (
          <AuthorNote kind="tier-list" version={patchCurrent.version} locale={locale} className="mb-8" />
        )}
        <MethodFold label={t("pages.tierList.howCalculated")} className="mb-8">
          <div className="space-y-3">
            <p>
              {t("pages.tierList.scorePre")}<strong className="text-chalk-100">{t("pages.tierList.scoreBold")}</strong>.
            </p>
            <p>{t("pages.tierList.p2")}</p>
            <p>
              {t("pages.tierList.p3pre")}
              <span className="text-gold-400">{t("pages.tierList.asterisk")}</span>{t("pages.tierList.p3post")}
            </p>
            <p>{t("pages.tierList.trends", { threshold: percent.format(THRESHOLD_NOTABLE) })}</p>
          </div>
        </MethodFold>

        <TierRows rows={tierRows} home="/tier-list">
        {filter && (
          <p className="mb-6 text-sm leading-relaxed text-chalk-500">
            {t("pages.tierList.filterNote")}
            {filter.type === "role" && (
              <>
                {" "}
                <Link href={pathRole(filter.value)} className="font-semibold text-gold-400 hover:text-gold-500">
                  {t("pages.tierList.seeRole", markersFilter(t, filter))} →
                </Link>
              </>
            )}
            {filter.type === "lane" && (
              <>
                {" "}
                <GuideLink guide={guideOfLane(filter.value, locale)} locale={locale} />
              </>
            )}
          </p>
        )}

        <PatchChanges
          t={t}
          locale={locale}
          rises={movers.rises}
          drops={movers.drops}
          changes={changes}
          version={patchCurrent?.version ?? null}
        />

        <PeekProvider dict={dict} labels={peekLabels}>
        <div className="space-y-12 sm:space-y-14">
          {ORDER_TIERS.map((tier) => {
            const entries = byTier.get(tier) ?? [];
            if (entries.length === 0) return null;
            const unfolded = open.has(tier);
            const rows = rowsByTier.get(tier) ?? [];

            return (
              <section key={tier} aria-labelledby={`tier-${tierId(tier)}`}>
                <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                  <BadgeTier tier={tier} size={unfolded ? "lg" : "md"} />
                  <div className="min-w-0 flex-1">
                    <h2
                      id={`tier-${tierId(tier)}`}
                      className={cn(
                        "display-caps text-chalk-100",
                        unfolded ? "text-[clamp(2.25rem,1.65rem+2vw,3.25rem)]" : "text-[2rem]",
                      )}
                    >
                      {t("pages.tierList.tier", { p: tier })}
                      <span className="score score-outline ml-3 text-[0.7em]">{entries.length}</span>
                    </h2>
                    <p className="mt-1.5 text-sm text-chalk-400 sm:text-base">{t(`pages.tierList.legend.${tier}`)}</p>
                  </div>
                  {!unfolded && (
                    <span aria-hidden className="tier-faces">
                      {entries.slice(0, FACES).map((e) => (
                        <LightImage
                          key={e.hero.slug}
                          src={e.hero.images.icon ?? usualIcon(e.hero.slug)}
                          alt=""
                          width={40}
                          height={40}
                        />
                      ))}
                    </span>
                  )}
                </div>

                {unfolded ? (
                  <TierTiles
                    rows={rows}
                    labels={labels}
                    start={offsets.get(tier) ?? 0}
                  />
                ) : (
                  // Closed, a tier holds only names and links (crawlers and page search read them); full rows mount on opening.
                  <TierFold
                    label={t("pages.tierList.openTier", { n: entries.length, p: tier })}
                    rows={rows}
                    labels={labels}
                  />
                )}
              </section>
            );
          })}
        </div>
        </PeekProvider>

        <AlsoSee
          t={t}
          title={titleNext}
          picks={picks}
          lists={lists}
          guide={guide ? { href: `/guides/${guide.slug}`, title: t("pages.guides.readGuide", { title: guide.short }) } : undefined}
        />

        <div aria-hidden className="eclat-rule mt-14" />
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-chalk-400">{t("pages.tierList.conclusion")}</p>
        <DiscordInvite t={t} context="tier" className="mt-8" />
        <PageSourcesBlock locale={locale} of={{ kind: "ranking" }} className="mt-10" />
        <SupportCard placement="TierList" className="mt-8" />
        </TierRows>
      </div>
      </TierTrack>
    </>
  );
}
