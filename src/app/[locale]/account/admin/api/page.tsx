import { Suspense } from "react";
import type { Metadata } from "next";
import { Kpi, RankBars, SERIES } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { PeriodChart, SitePeriodBar, siteTile, siteWindowOf } from "@/components/admin/site-parts";
import { Empty, MatomoFresh, MatomoProblem, Panel, Waiting } from "@/components/admin/ui";
import { CardsTable } from "@/components/cards-table";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { apiReport } from "@/lib/admin/matomo";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";
import { relativeChange } from "@/lib/bot/stats";

/** Site admin panel: the calls of the public API, per endpoint and status (its own Matomo site). */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "api");

export default async function SiteApiPage({ params, searchParams }: Params) {
  const { user } = await requireAdmin();
  const { locale } = await params;
  const t = createT(locale);
  const f = adminFormat(locale);
  const period = sitePeriod(siteWindowOf((await searchParams).window), new Date());
  return (
    <AdminShell
      t={t}
      locale={locale}
      user={user}
      panel="site"
      section="api"
      lead={t("pages.admin.apiLead")}
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin/api" period={period} />}
    >
      <Suspense fallback={<Waiting t={t} tiles={2} />}>
        <Api t={t} f={f} locale={locale} period={period} />
      </Suspense>
    </AdminShell>
  );
}

async function Api({ t, f, locale, period }: { t: T; f: AdminFormat; locale: Locale; period: SitePeriod }) {
  const report = await apiReport(period);
  if (!report.ok) return <MatomoProblem t={t} reason={report.reason} />;
  const { calls, days, endpoints, statuses } = report.data;
  const total = endpoints?.reduce((n, e) => n + e.calls, 0) ?? 0;
  const errors = endpoints?.reduce((n, e) => n + e.errors, 0) ?? 0;
  const missing = <Empty>{t("pages.admin.matomo.partMissing")}</Empty>;
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3">
        <Kpi label={t("pages.admin.calls")} value={f.tile(calls.current)} change={relativeChange(calls)} {...siteTile(t, locale)} />
        {endpoints && total > 0 && <Kpi label={t("pages.admin.apiErrors")} value={f.percent(errors / total)} changeLabel={t("pages.admin.errorCount", { count: f.number(errors) })} locale={locale} />}
      </dl>
      <PeriodChart t={t} f={f} locale={locale} period={period} title={t("pages.admin.callsOverTime")} rows={days} series={[{ id: "calls", label: t("pages.admin.calls") }]} unit={t("pages.admin.callsUnit")} height="h-56" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title={t("pages.admin.endpoints")}>
          {endpoints ? (
            <CardsTable
              className="mt-3"
              caption={t("pages.admin.endpoints")}
              cards={false}
              t={t}
              rows={endpoints}
              rowKey={(e) => e.id}
              empty={t("pages.botAdmin.chartEmpty")}
              columns={[
                { key: "endpoint", label: t("pages.admin.endpoint"), head: true, cell: (e) => <span className="break-all">{e.id}</span> },
                { key: "calls", label: t("pages.admin.calls"), cell: (e) => f.number(e.calls) },
                { key: "errors", label: t("pages.admin.errors"), cell: (e) => <span className={e.errors ? "text-blood-400" : undefined}>{f.number(e.errors)}</span> },
              ]}
            />
          ) : (
            missing
          )}
        </Panel>
        <Panel title={t("pages.admin.statuses")}>
          {statuses ? (
            <RankBars rows={statuses.map((s) => ({ id: s.id, name: s.id, label: s.id, value: s.calls }))} format={f.number} color={SERIES[1]} empty={t("pages.botAdmin.chartEmpty")} />
          ) : (
            missing
          )}
        </Panel>
      </div>
      <MatomoFresh t={t} f={f} report={report} />
    </div>
  );
}
