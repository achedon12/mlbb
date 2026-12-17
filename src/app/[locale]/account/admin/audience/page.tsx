import { Suspense } from "react";
import type { Metadata } from "next";
import { Kpi, SegmentedBar, SERIES } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { PeriodChart, ReportRanking, SitePeriodBar, siteTile, siteWindowOf } from "@/components/admin/site-parts";
import { Block, Empty, MatomoFresh, MatomoProblem, Panel, Waiting } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { liveReport, sourcesReport, trafficReport, type Row } from "@/lib/admin/matomo";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";
import { relativeChange } from "@/lib/bot/stats";

/** Site admin panel: how many come, whether they come back, from where and on what. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "audience");

export default async function SiteAudiencePage({ params, searchParams }: Params) {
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
      section="audience"
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin/audience" period={period} />}
    >
      <Suspense fallback={<Waiting t={t} tiles={0} panels={0} />}>
        <Live t={t} f={f} locale={locale} />
      </Suspense>
      <Suspense fallback={<Waiting t={t} panels={1} />}>
        <Traffic {...common} />
      </Suspense>
      <Suspense fallback={<Waiting t={t} tiles={0} />}>
        <Sources {...common} />
      </Suspense>
    </AdminShell>
  );
}

type Common = { t: T; f: AdminFormat; locale: Locale; period: SitePeriod };

/** Left out when it cannot be read: the traffic below says why. */
async function Live({ t, f, locale }: Omit<Common, "period">) {
  const live = await liveReport();
  if (!live.ok) return null;
  const { visitors, actions, visitsToday } = live.data;
  return (
    <Block id="live" title={t("pages.admin.now")}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Kpi label={t("pages.admin.liveVisitors")} value={f.number(visitors)} changeLabel={t("pages.admin.last30")} locale={locale} />
        <Kpi label={t("pages.admin.liveActions")} value={f.number(actions)} changeLabel={t("pages.admin.last30")} locale={locale} />
        {visitsToday !== null && <Kpi className="max-sm:col-span-2" label={t("pages.admin.visitsToday")} value={f.number(visitsToday)} changeLabel={t("pages.admin.sinceMidnight")} locale={locale} />}
      </dl>
    </Block>
  );
}

async function Traffic({ t, f, locale, period }: Common) {
  const report = await trafficReport(period);
  if (!report.ok) return <MatomoProblem t={t} reason={report.reason} />;
  const { current: c, previous: p, days } = report.data;
  const tile = siteTile(t, locale);
  const change = (key: "visits" | "dailyVisitors" | "actions" | "actionsPerVisit" | "bounceRate" | "averageTime") => relativeChange({ current: c[key], previous: p[key] });
  return (
    <Block id="traffic" title={t("pages.admin.traffic")} aside={<MatomoFresh t={t} f={f} report={report} />}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi label={t("pages.admin.visits")} value={f.tile(c.visits)} change={change("visits")} {...tile} />
          <Kpi label={t("pages.admin.dailyVisitors")} value={f.tile(c.dailyVisitors)} change={change("dailyVisitors")} {...tile} />
          {c.returning !== null && (
            <Kpi
              label={t("pages.admin.returningVisits")}
              value={f.tile(c.returning)}
              change={p.returning === null ? null : relativeChange({ current: c.returning, previous: p.returning })}
              {...tile}
            />
          )}
          <Kpi label={t("pages.admin.actions")} value={f.tile(c.actions)} change={change("actions")} {...tile} />
          <Kpi label={t("pages.admin.actionsPerVisit")} value={f.decimal(c.actionsPerVisit)} change={change("actionsPerVisit")} {...tile} />
          <Kpi label={t("pages.admin.averageTime")} value={f.duration(c.averageTime)} change={change("averageTime")} {...tile} />
          <Kpi label={t("pages.admin.bounceRate")} value={f.percent(c.bounceRate)} change={change("bounceRate")} goodWhenUp={false} {...tile} />
        </dl>
        <PeriodChart
          t={t}
          f={f}
          locale={locale}
          period={period}
          title={t("pages.admin.visitsOverTime")}
          rows={days}
          series={
            c.returning === null
              ? [{ id: "visits", label: t("pages.admin.visits") }]
              : [
                  { id: "new", label: t("pages.admin.newVisits") },
                  { id: "returning", label: t("pages.admin.returningVisits") },
                ]
          }
          unit={t("pages.admin.visitsUnit")}
          height="h-56 lg:h-72"
        />
      </div>
    </Block>
  );
}

const CHANNELS = ["direct", "search", "website", "campaign", "social"];

async function Sources({ t, f, locale, period }: Common) {
  const report = await sourcesReport(period);
  // Same source as the traffic above, which has already said what is wrong.
  if (!report.ok) return null;
  const { channels, referrers, countries, devices, browsers } = report.data;
  const shares = (title: string, rows: Row[] | null, label: (id: string) => string) => (
    <Panel title={title}>
      {!rows ? (
        <Empty>{t("pages.admin.matomo.partMissing")}</Empty>
      ) : rows.some((r) => r.visits > 0) ? (
        <SegmentedBar
          parts={rows.slice(0, SERIES.length).map((r, i) => ({ id: r.id, label: label(r.id), value: r.visits, color: SERIES[i] }))}
          label={title}
          format={f.number}
          locale={locale}
        />
      ) : (
        <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
      )}
    </Panel>
  );
  return (
    <Block id="sources" title={t("pages.admin.sources")} lead={t("pages.admin.sourcesLead")}>
      <div className="grid gap-4 xl:grid-cols-2">
        <ReportRanking t={t} f={f} title={t("pages.admin.channelsTitle")} rows={channels} label={(id) => (CHANNELS.includes(id) ? t(`pages.admin.channels.${id}`) : id)} />
        <ReportRanking t={t} f={f} title={t("pages.admin.referrers")} rows={referrers} color={SERIES[1]} />
        <ReportRanking t={t} f={f} title={t("pages.admin.countries")} rows={countries} color={SERIES[3]} label={(id) => (id === "xx" ? t("pages.admin.unknown") : f.country(id))} />
        <div className="space-y-4">
          {shares(t("pages.admin.devicesTitle"), devices, (id) => t(`pages.admin.devices.${id}`))}
          <ReportRanking t={t} f={f} title={t("pages.admin.browsers")} rows={browsers} color={SERIES[1]} />
        </div>
      </div>
    </Block>
  );
}
