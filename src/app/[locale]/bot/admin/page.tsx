import { Suspense } from "react";
import type { Metadata } from "next";
import { BotWindows, Health, windowOf } from "@/components/admin/bot-parts";
import { FlowColumns, Kpi, OTHER_COLOR, SERIES, StackedColumns } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { AlertList, Block, Panel, Problem, Waiting } from "@/components/admin/ui";
import { ActionLink } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { botAlerts } from "@/lib/admin/alerts";
import { adminFormat, bucketLabels, type AdminFormat } from "@/lib/admin/format";
import { botStats, type BotStats } from "@/lib/bot/client";
import { adminStats, OTHER, relativeChange, type AdminStats, type StatsWindow } from "@/lib/bot/stats";
import { listBackups, readStatus } from "@/lib/db-backup";

/**
 * Bot admin panel, overview: what needs attention, the bot's health, the
 * figures of the window against the one before. The Discord id is checked
 * against BOT_SUPER_ADMIN_IDS on every request, here and on every other page
 * of the panel; anyone else gets the same 404 as a missing page. Everything
 * is server-rendered; the slow parts stream in after the frame.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "overview");

export default async function BotOverviewPage({ params, searchParams }: Params) {
  const { locale } = await params;
  const query = await searchParams;
  const gate = await botAdmin(locale, query.login === "failed");
  if (gate.state !== "admin") return gate.login;

  const t = createT(locale);
  const f = adminFormat(locale);
  const window = windowOf(query.window);
  const now = new Date();
  const stats = adminStats(window, now).catch((): AdminStats | null => null);
  const health = botStats(gate.config).catch((): BotStats | null => null);

  return (
    <AdminShell
      t={t}
      locale={locale}
      user={gate.user}
      panel="bot"
      section="overview"
      title={t("pages.botAdmin.title")}
      lead={t("pages.botAdmin.lead")}
      window={window}
      toolbar={<BotWindows t={t} path="/bot/admin" current={window} />}
    >
      <Suspense fallback={<Waiting t={t} />}>
        <Alerts t={t} f={f} stats={stats} health={health} now={now} />
        <Figures t={t} f={f} stats={stats} locale={locale} window={window} />
      </Suspense>
    </AdminShell>
  );
}

async function Alerts({ t, f, stats, health, now }: { t: T; f: AdminFormat; stats: Promise<AdminStats | null>; health: Promise<BotStats | null>; now: Date }) {
  const [figures, live, backups] = await Promise.all([
    stats,
    health,
    Promise.all([listBackups(), readStatus()]).then(
      ([files, status]) => ({ files, status }),
      () => null,
    ),
  ]);
  const alerts = botAlerts({ health: live, stats: figures, backups, now });
  return (
    <>
      <Block id="attention" title={t("pages.admin.attention")}>
        <AlertList
          clear={t("pages.admin.allClear")}
          items={alerts.map((a) => ({ ...a, text: t(`pages.botAdmin.alerts.${a.id}`), count: a.count === undefined ? undefined : f.number(a.count) }))}
        />
      </Block>
      <Health t={t} f={f} health={live} />
    </>
  );
}

async function Figures({ t, f, stats: pending, locale, window }: { t: T; f: AdminFormat; stats: Promise<AdminStats | null>; locale: Locale; window: StatsWindow }) {
  const stats = await pending;
  if (!stats) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const k = stats.kpis;
  const tile = { changeLabel: t(`pages.botAdmin.vsPrevious.${window}`), noBase: t("pages.botAdmin.noBase"), locale };
  const { labels, long } = bucketLabels(stats.keys, stats.bucket, f, t);
  return (
    <>
      <Block id="figures" title={t("pages.admin.figures")}>
        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi
            hero
            className="col-span-2 xl:row-span-2"
            label={t("pages.botAdmin.kpi.commands")}
            value={f.tile(k.commands.current)}
            change={relativeChange(k.commands)}
            trend={stats.commands.perBucket.map((b) => b.total)}
            {...tile}
          />
          <Kpi label={t("pages.botAdmin.kpi.servers")} value={f.tile(k.servers.current)} change={relativeChange(k.servers)} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.members")} value={f.tile(k.members.current)} change={relativeChange(k.members)} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.activeGuilds")} value={f.tile(stats.commands.activeGuilds.current)} change={relativeChange(stats.commands.activeGuilds)} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.players")} value={f.tile(k.players.current)} change={relativeChange(k.players)} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.errorRate")} value={f.percent(k.errorRate.current)} change={relativeChange(k.errorRate)} goodWhenUp={false} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.p95")} value={f.ms(k.p95.current)} change={relativeChange(k.p95)} goodWhenUp={false} {...tile} />
          <Kpi
            label={t("pages.botAdmin.kpi.delivered")}
            value={f.tile(stats.announcements.sent)}
            change={relativeChange({ current: stats.announcements.sent, previous: stats.announcements.previous.sent })}
            {...tile}
          />
          <Kpi label={t("pages.botAdmin.kpi.votes")} value={f.tile(stats.votes.current)} change={relativeChange(stats.votes)} {...tile} />
        </dl>
      </Block>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t(`pages.botAdmin.perBucket.${stats.bucket}`)} aside={<ActionLink href={`/bot/admin/commands?window=${window}`}>{t("pages.admin.details")}</ActionLink>}>
          <StackedColumns
            title={t(`pages.botAdmin.perBucket.${stats.bucket}`)}
            rows={stats.commands.perBucket}
            series={stats.commands.series.map((id, i) => ({
              id,
              label: id === OTHER ? t("pages.botAdmin.other") : `/${id}`,
              color: id === OTHER ? OTHER_COLOR : SERIES[i % SERIES.length],
            }))}
            labels={labels}
            long={long}
            format={f.number}
            unitLabel={t("pages.botAdmin.commandsUnit")}
            empty={t("pages.botAdmin.chartEmpty")}
            locale={locale}
            height="h-56"
          />
        </Panel>
        <Panel title={t("pages.botAdmin.flowTitle")} aside={<ActionLink href="/bot/admin/servers">{t("pages.admin.details")}</ActionLink>}>
          <FlowColumns
            title={t("pages.botAdmin.flowTitle")}
            rows={stats.servers.flow}
            labels={labels}
            long={long}
            format={f.number}
            joinsLabel={t("pages.botAdmin.joins")}
            leavesLabel={t("pages.botAdmin.leaves")}
            empty={t("pages.botAdmin.chartEmpty")}
          />
        </Panel>
      </div>
    </>
  );
}
