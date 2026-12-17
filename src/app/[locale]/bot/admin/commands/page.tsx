import { Suspense } from "react";
import type { Metadata } from "next";
import { BotWindows, LocaleBar, windowOf } from "@/components/admin/bot-parts";
import { Kpi, OTHER_COLOR, RankBars, SERIES, StackedColumns, STATUS } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Panel, Problem, Waiting } from "@/components/admin/ui";
import { CardsTable } from "@/components/cards-table";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { adminFormat, bucketLabels, type AdminFormat } from "@/lib/admin/format";
import { commandStats, OTHER, periodOf, relativeChange, type StatsWindow } from "@/lib/bot/stats";

/** Bot admin panel: what people run, how often it fails, how long it takes. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "commands");

export default async function BotCommandsPage({ params, searchParams }: Params) {
  const { locale } = await params;
  const query = await searchParams;
  const gate = await botAdmin(locale, query.login === "failed");
  if (gate.state !== "admin") return gate.login;
  const t = createT(locale);
  const window = windowOf(query.window);
  return (
    <AdminShell
      t={t}
      locale={locale}
      user={gate.user}
      panel="bot"
      section="commands"
      lead={t("pages.botAdmin.commandsLead")}
      window={window}
      toolbar={<BotWindows t={t} path="/bot/admin/commands" current={window} />}
    >
      <Suspense fallback={<Waiting t={t} />}>
        <Commands t={t} f={adminFormat(locale)} locale={locale} window={window} />
      </Suspense>
    </AdminShell>
  );
}

async function Commands({ t, f, locale, window }: { t: T; f: AdminFormat; locale: Locale; window: StatsWindow }) {
  const now = new Date();
  const stats = await commandStats(window, now).catch(() => null);
  if (!stats) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const { keys, bucket } = periodOf(window, now);
  const { labels, long } = bucketLabels(keys, bucket, f, t);
  const tile = { changeLabel: t(`pages.botAdmin.vsPrevious.${window}`), noBase: t("pages.botAdmin.noBase"), locale };
  const chart = { labels, long, format: f.number, empty: t("pages.botAdmin.chartEmpty"), locale };
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label={t("pages.botAdmin.kpi.commands")} value={f.tile(stats.total)} change={relativeChange({ current: stats.total, previous: stats.previous.total })} {...tile} />
        <Kpi label={t("pages.botAdmin.kpi.activeGuilds")} value={f.tile(stats.activeGuilds.current)} change={relativeChange(stats.activeGuilds)} {...tile} />
        <Kpi label={t("pages.botAdmin.kpi.errorRate")} value={f.percent(stats.errorRate)} change={relativeChange({ current: stats.errorRate, previous: stats.previous.errorRate })} goodWhenUp={false} {...tile} />
        <Kpi label={t("pages.botAdmin.kpi.p95")} value={f.ms(stats.p95)} change={relativeChange({ current: stats.p95, previous: stats.previous.p95 })} goodWhenUp={false} {...tile} />
      </dl>
      <Panel title={t(`pages.botAdmin.perBucket.${bucket}`)}>
        <StackedColumns
          title={t(`pages.botAdmin.perBucket.${bucket}`)}
          rows={stats.perBucket}
          series={stats.series.map((id, i) => ({
            id,
            label: id === OTHER ? t("pages.botAdmin.other") : `/${id}`,
            color: id === OTHER ? OTHER_COLOR : SERIES[i % SERIES.length],
          }))}
          unitLabel={t("pages.botAdmin.commandsUnit")}
          height="h-56 lg:h-72"
          {...chart}
        />
      </Panel>
      <Panel title={t("pages.botAdmin.topCommands")}>
        <CardsTable
          className="mt-3"
          caption={t("pages.botAdmin.topCommands")}
          t={t}
          rows={stats.top}
          rowKey={(c) => c.command}
          empty={t("pages.botAdmin.chartEmpty")}
          columns={[
            { key: "command", label: t("pages.botAdmin.command"), head: true, cell: (c) => <span className="font-semibold text-gold-400">/{c.command}</span> },
            { key: "count", label: t("pages.botAdmin.runs"), cell: (c) => f.number(c.count) },
            { key: "share", label: t("pages.botAdmin.share"), cell: (c) => f.percent(stats.total ? c.count / stats.total : 0) },
            {
              key: "errors",
              label: t("pages.botAdmin.failed"),
              cell: (c) => (
                <span className={c.errors ? "text-blood-400" : undefined}>
                  {f.number(c.errors)} ({f.percent(c.count ? c.errors / c.count : 0)})
                </span>
              ),
            },
            { key: "p95", label: t("pages.botAdmin.kpi.p95"), cell: (c) => f.ms(c.p95) },
          ]}
        />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t(`pages.botAdmin.errorsPerBucket.${bucket}`)}>
          <StackedColumns
            title={t(`pages.botAdmin.errorsPerBucket.${bucket}`)}
            rows={stats.perBucket.map((b) => ({ key: b.key, values: { errors: b.errors } }))}
            series={[{ id: "errors", label: t("pages.botAdmin.failed"), color: STATUS.bad }]}
            unitLabel={t("pages.botAdmin.failed")}
            height="h-36"
            {...chart}
          />
        </Panel>
        <Panel title={t(`pages.botAdmin.p95PerBucket.${bucket}`)}>
          <StackedColumns
            title={t(`pages.botAdmin.p95PerBucket.${bucket}`)}
            rows={stats.perBucket.map((b) => ({ key: b.key, values: { p95: b.p95 } }))}
            series={[{ id: "p95", label: "p95", color: SERIES[1] }]}
            unitLabel={t("pages.botAdmin.msUnit")}
            height="h-36"
            {...chart}
          />
        </Panel>
        <Panel title={t("pages.botAdmin.topGuilds")}>
          <RankBars
            rows={stats.topGuilds.map((g) => ({ id: g.id, name: g.name, label: g.name, value: g.count }))}
            format={f.number}
            color={SERIES[1]}
            empty={t("pages.botAdmin.chartEmpty")}
          />
        </Panel>
        <LocaleBar t={t} f={f} locale={locale} title={t("pages.botAdmin.commandLocales")} rows={stats.locales} />
      </div>
    </div>
  );
}
