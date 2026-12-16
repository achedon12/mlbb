import { Suspense } from "react";
import type { Metadata } from "next";
import { RankBars, SERIES } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { Delta, SitePeriodBar, siteWindowOf } from "@/components/admin/site-parts";
import { Block, Empty, MatomoFresh, MatomoProblem, Panel, Waiting } from "@/components/admin/ui";
import { CardsTable } from "@/components/cards-table";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { eventsReport, GAME_CATEGORIES, type EventsReport } from "@/lib/admin/matomo";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";

/** Site admin panel: the goals reached, the plays of the games, every other thing counted as an event. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "events");

export default async function SiteEventsPage({ params, searchParams }: Params) {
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
      section="events"
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin/events" period={period} />}
    >
      <Suspense fallback={<Waiting t={t} tiles={0} />}>
        <Events t={t} f={f} period={period} />
      </Suspense>
    </AdminShell>
  );
}

type Category = NonNullable<EventsReport["categories"]>[number];

async function Events({ t, f, period }: { t: T; f: AdminFormat; period: SitePeriod }) {
  const report = await eventsReport(period);
  if (!report.ok) return <MatomoProblem t={t} reason={report.reason} />;
  const { categories, goals } = report.data;
  const games = categories?.filter((c) => GAME_CATEGORIES.includes(c.id)) ?? [];
  const others = categories?.filter((c) => !GAME_CATEGORIES.includes(c.id)) ?? [];
  // Names as Matomo holds them: they are how its own reports and goals call them.
  const card = (c: Category, color: string) => (
    <Panel
      key={c.id}
      title={c.id}
      aside={
        <span className="flex items-baseline gap-2">
          <Delta t={t} f={f} current={c.events} previous={c.previous} />
          <span className="font-heading text-xl font-bold tabular-nums text-chalk-100">{f.number(c.events)}</span>
        </span>
      }
    >
      <RankBars rows={c.actions.map((a) => ({ id: a.id, name: a.id, label: a.id, value: a.events }))} format={f.number} color={color} empty={t("pages.botAdmin.chartEmpty")} />
    </Panel>
  );
  const list = (rows: Category[], color: string) =>
    !categories ? (
      <Empty>{t("pages.admin.matomo.partMissing")}</Empty>
    ) : rows.length ? (
      <div className="grid items-start gap-4 md:grid-cols-2">{rows.map((c) => card(c, color))}</div>
    ) : (
      <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
    );
  return (
    <>
      <Block id="goals" title={t("pages.admin.goals")} aside={<MatomoFresh t={t} f={f} report={report} />}>
        {!goals ? (
          <Empty>{t("pages.admin.matomo.partMissing")}</Empty>
        ) : goals.length ? (
          <CardsTable
            caption={t("pages.admin.goals")}
            cards={false}
            t={t}
            rows={goals.toSorted((a, b) => (b.conversions ?? -1) - (a.conversions ?? -1))}
            rowKey={(g) => String(g.id)}
            columns={[
              { key: "name", label: t("pages.admin.goal"), head: true, cell: (g) => <span className="break-words">{g.name}</span> },
              { key: "conversions", label: t("pages.admin.conversions"), cell: (g) => (g.conversions === null ? "–" : f.number(g.conversions)) },
              { key: "change", label: t("pages.admin.change"), cell: (g) => (g.conversions === null ? "–" : <Delta t={t} f={f} current={g.conversions} previous={g.previous} />) },
            ]}
          />
        ) : (
          <Empty>{t("pages.admin.noGoal")}</Empty>
        )}
      </Block>
      <Block id="games" title={t("pages.admin.gamesTitle")} lead={t("pages.admin.gamesLead")}>
        {list(games, SERIES[0])}
      </Block>
      <Block id="others" title={t("pages.admin.otherEvents")}>
        {list(others, SERIES[1])}
      </Block>
    </>
  );
}
