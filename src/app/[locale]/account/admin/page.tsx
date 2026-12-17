import { Suspense } from "react";
import type { Metadata } from "next";
import { Kpi } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { PeriodChart, SitePeriodBar, siteTile, siteWindowOf } from "@/components/admin/site-parts";
import { AlertList, Block, MatomoFresh, MatomoProblem, Problem, Waiting, type AlertItem } from "@/components/admin/ui";
import { ActionLink } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { liveReport, trafficReport } from "@/lib/admin/matomo";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";
import { buildFigures, communityFigures, moderationFigures } from "@/lib/admin/site-stats";
import { relativeChange } from "@/lib/bot/stats";

/**
 * Site admin panel, overview: what waits for someone, who is on the site,
 * the audience and the community at a glance. A visitor who is not an admin
 * gets the 404 of any missing page, signed out included (`requireAdmin`).
 * Each block waits for its own source: Matomo being down or not configured
 * never hides the rest.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "overview");

export default async function SiteOverviewPage({ params, searchParams }: Params) {
  const { user } = await requireAdmin();
  const { locale } = await params;
  const t = createT(locale);
  const f = adminFormat(locale);
  const period = sitePeriod(siteWindowOf((await searchParams).window), new Date());
  const common = { t, f, locale, period };
  return (
    <AdminShell
      t={t}
      locale={locale}
      user={user}
      panel="site"
      section="overview"
      title={t("pages.admin.title")}
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin" period={period} />}
    >
      <Block id="attention" title={t("pages.admin.attention")}>
        <Suspense fallback={<Waiting t={t} tiles={0} panels={0} />}>
          <Attention t={t} f={f} />
        </Suspense>
      </Block>
      <Block id="audience" title={t("pages.admin.nav.site.audience")} aside={<ActionLink href={`/account/admin/audience?window=${period.window}`}>{t("pages.admin.details")}</ActionLink>}>
        <Suspense fallback={<Waiting t={t} panels={1} />}>
          <Audience {...common} />
        </Suspense>
      </Block>
      <Block id="community" title={t("pages.admin.nav.site.community")} aside={<ActionLink href={`/account/admin/community?window=${period.window}`}>{t("pages.admin.details")}</ActionLink>}>
        <Suspense fallback={<Waiting t={t} panels={0} />}>
          <Community {...common} />
        </Suspense>
      </Block>
    </AdminShell>
  );
}

type Common = { t: T; f: AdminFormat; locale: Locale; period: SitePeriod };

async function Attention({ t, f }: { t: T; f: AdminFormat }) {
  const now = new Date();
  const figures = await moderationFigures().catch(() => null);
  if (!figures) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const waiting = (id: string, text: string, count: number, oldest: Date | null): AlertItem[] =>
    count ? [{ id, tone: "warning", text: `${text} ${t("pages.admin.oldest", { age: f.duration(oldest ? (now.getTime() - oldest.getTime()) / 1000 : 0) })}`, count: f.number(count), href: "/community/moderation" }] : [];
  return (
    <AlertList
      clear={t("pages.admin.nothingWaiting")}
      items={[
        ...waiting("reports", t("pages.admin.openReports"), figures.reports, figures.oldestReport),
        ...waiting("dataReports", t("pages.admin.openDataReports"), figures.dataReports, figures.oldestDataReport),
      ]}
    />
  );
}

async function Audience({ t, f, locale, period }: Common) {
  const [traffic, live] = await Promise.all([trafficReport(period), liveReport()]);
  if (!traffic.ok) return <MatomoProblem t={t} reason={traffic.reason} />;
  const { current, previous, days } = traffic.data;
  const tile = siteTile(t, locale);
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label={t("pages.admin.visits")} value={f.tile(current.visits)} change={relativeChange({ current: current.visits, previous: previous.visits })} {...tile} />
        <Kpi label={t("pages.admin.dailyVisitors")} value={f.tile(current.dailyVisitors)} change={relativeChange({ current: current.dailyVisitors, previous: previous.dailyVisitors })} {...tile} />
        <Kpi label={t("pages.admin.bounceRate")} value={f.percent(current.bounceRate)} change={relativeChange({ current: current.bounceRate, previous: previous.bounceRate })} goodWhenUp={false} {...tile} />
        {live.ok && <Kpi label={t("pages.admin.liveVisitors")} value={f.number(live.data.visitors)} changeLabel={t("pages.admin.last30")} locale={locale} />}
      </dl>
      <PeriodChart
        t={t}
        f={f}
        locale={locale}
        period={period}
        title={t("pages.admin.visitsOverTime")}
        rows={days}
        series={
          current.returning === null
            ? [{ id: "visits", label: t("pages.admin.visits") }]
            : [
                { id: "new", label: t("pages.admin.newVisits") },
                { id: "returning", label: t("pages.admin.returningVisits") },
              ]
        }
        unit={t("pages.admin.visitsUnit")}
        height="h-56"
      />
      <MatomoFresh t={t} f={f} report={traffic} />
    </div>
  );
}

async function Community({ t, f, locale, period }: Common) {
  const [figures, builds] = await Promise.all([communityFigures(period).catch(() => null), buildFigures(period).catch(() => null)]);
  const tile = siteTile(t, locale);
  return (
    <div className="space-y-4">
      {!figures && <Problem title={t("pages.botAdmin.databaseUnreachable")} />}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {figures && (
          <>
            <Kpi label={t("pages.admin.newAccounts")} value={f.number(figures.accounts.current)} change={relativeChange(figures.accounts)} {...tile} />
            <Kpi label={t("pages.admin.newThreads")} value={f.number(figures.forum.threads.current)} change={relativeChange(figures.forum.threads)} {...tile} />
            <Kpi label={t("pages.admin.newReplies")} value={f.number(figures.forum.replies.current)} change={relativeChange(figures.forum.replies)} {...tile} />
          </>
        )}
        {builds && <Kpi label={t("pages.admin.newBuilds")} value={f.number(builds.builds.current)} change={relativeChange(builds.builds)} {...tile} />}
      </dl>
    </div>
  );
}
