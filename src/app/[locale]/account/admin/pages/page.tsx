import { Suspense } from "react";
import type { Metadata } from "next";
import { RankBars, SERIES } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { SitePeriodBar, siteWindowOf } from "@/components/admin/site-parts";
import { Empty, MatomoFresh, MatomoProblem, Panel, Waiting } from "@/components/admin/ui";
import { CardsTable } from "@/components/cards-table";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { pagesReport, type PagesReport } from "@/lib/admin/matomo";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";

/** Site admin panel: the pages read, the ones visits start on, what the search is asked and does not find. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "pages");

export default async function SitePagesPage({ params, searchParams }: Params) {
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
      section="pages"
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin/pages" period={period} />}
    >
      <Suspense fallback={<Waiting t={t} tiles={0} />}>
        <Pages t={t} f={f} period={period} />
      </Suspense>
    </AdminShell>
  );
}

async function Pages({ t, f, period }: { t: T; f: AdminFormat; period: SitePeriod }) {
  const report = await pagesReport(period);
  if (!report.ok) return <MatomoProblem t={t} reason={report.reason} />;
  const { top, entries, searches, emptySearches } = report.data;
  const missing = <Empty>{t("pages.admin.matomo.partMissing")}</Empty>;
  const empty = t("pages.botAdmin.chartEmpty");
  const path = (p: string) => <span className="break-all font-semibold text-chalk-100">{p}</span>;
  const terms = (rows: PagesReport["searches"], color: string) =>
    rows ? <RankBars rows={rows.map((r) => ({ id: r.term, name: r.term, label: r.term, value: r.searches }))} format={f.number} color={color} empty={empty} /> : missing;
  return (
    <div className="space-y-4">
      <Panel title={t("pages.admin.topPages")}>
        {top ? (
          <CardsTable
            className="mt-3"
            caption={t("pages.admin.topPages")}
            t={t}
            rows={top}
            rowKey={(r, i) => `${r.path}-${i}`}
            empty={empty}
            columns={[
              { key: "path", label: t("pages.admin.page"), head: true, cell: (r) => path(r.path) },
              { key: "visits", label: t("pages.admin.visits"), cell: (r) => f.number(r.visits) },
              { key: "views", label: t("pages.admin.views"), cell: (r) => f.number(r.views) },
              { key: "time", label: t("pages.admin.averageTime"), cell: (r) => f.duration(r.averageTime) },
              { key: "exit", label: t("pages.admin.exitRate"), cell: (r) => f.percent(r.exitRate) },
            ]}
          />
        ) : (
          missing
        )}
      </Panel>
      <Panel title={t("pages.admin.entryPages")} note={t("pages.admin.entryPagesNote")}>
        {entries ? (
          <CardsTable
            className="mt-3"
            caption={t("pages.admin.entryPages")}
            t={t}
            rows={entries}
            rowKey={(r, i) => `${r.path}-${i}`}
            empty={empty}
            columns={[
              { key: "path", label: t("pages.admin.page"), head: true, cell: (r) => path(r.path) },
              { key: "entries", label: t("pages.admin.entries"), cell: (r) => f.number(r.entries) },
              { key: "bounce", label: t("pages.admin.bounceRate"), cell: (r) => f.percent(r.bounceRate) },
            ]}
          />
        ) : (
          missing
        )}
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t("pages.admin.searches")}>{terms(searches, SERIES[1])}</Panel>
        <Panel title={t("pages.admin.emptySearches")} note={t("pages.admin.emptySearchesNote")}>
          {terms(emptySearches, SERIES[2])}
        </Panel>
      </div>
      <MatomoFresh t={t} f={f} report={report} />
    </div>
  );
}
