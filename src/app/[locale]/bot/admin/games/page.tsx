import { Suspense } from "react";
import type { Metadata } from "next";
import { BotWindows, windowOf } from "@/components/admin/bot-parts";
import { Kpi, RankBars, SERIES, StackedColumns } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Panel, Problem, Waiting } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { adminFormat, bucketLabels, type AdminFormat } from "@/lib/admin/format";
import { dailySubscriptions } from "@/lib/bot/admin-lists";
import { dailyStats, relativeChange, type StatsWindow } from "@/lib/bot/stats";
import { DAILY_LABEL, gameLabel } from "@/lib/bot/type-label";

/** Bot admin panel: who plays the daily games on Discord, which servers post them, and when. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "games");

export default async function BotGamesPage({ params, searchParams }: Params) {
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
      section="games"
      lead={t("pages.botAdmin.gamesLead")}
      window={window}
      toolbar={<BotWindows t={t} path="/bot/admin/games" current={window} />}
    >
      <Suspense fallback={<Waiting t={t} tiles={3} />}>
        <Games t={t} f={adminFormat(locale)} locale={locale} window={window} />
      </Suspense>
    </AdminShell>
  );
}

async function Games({ t, f, locale, window }: { t: T; f: AdminFormat; locale: Locale; window: StatsWindow }) {
  const stats = await dailyStats(window).catch(() => null);
  const posted = stats && (await dailySubscriptions().catch(() => null));
  if (!stats || !posted) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const tile = { changeLabel: t(`pages.botAdmin.vsPrevious.${window}`), noBase: t("pages.botAdmin.noBase"), locale };
  const hours = posted.hours.map(({ hour }) => `${String(hour).padStart(2, "0")}:00`);
  const empty = t("pages.botAdmin.chartEmpty");
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <Kpi label={t("pages.botAdmin.uniquePlayers")} value={f.tile(stats.players)} change={relativeChange({ current: stats.players, previous: stats.playersBefore })} {...tile} />
        <Kpi label={t("pages.botAdmin.results")} value={f.tile(stats.results.current)} change={relativeChange(stats.results)} {...tile} />
        <Kpi className="max-xl:col-span-2" label={t("pages.botAdmin.playingServers")} value={f.tile(stats.guilds.current)} change={relativeChange(stats.guilds)} {...tile} />
      </dl>
      <Panel title={t("pages.botAdmin.playersPerDay")} note={t("pages.botAdmin.playersPerDayNote")}>
        <StackedColumns
          title={t("pages.botAdmin.playersPerDay")}
          rows={stats.perDay.map((d) => ({ key: d.day, values: d.values }))}
          series={stats.games.map((id, i) => ({ id, label: gameLabel(t, id), color: SERIES[i % SERIES.length] }))}
          {...bucketLabels(stats.perDay.map((d) => d.day), "day", f, t)}
          format={f.number}
          unitLabel={t("pages.botAdmin.playersUnit")}
          empty={empty}
          locale={locale}
          height="h-56"
        />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title={t("pages.botAdmin.topPlaying")} note={t("pages.botAdmin.results")}>
          <RankBars rows={stats.topGuilds.map((g) => ({ id: g.id, name: g.name, label: g.name, value: g.results }))} format={f.number} color={SERIES[1]} empty={empty} />
        </Panel>
        <Panel title={t("pages.botAdmin.postedGames")} note={t("pages.botAdmin.postedGamesNote")}>
          <RankBars
            rows={posted.games
              .map((g) => ({ id: g.field, name: t(DAILY_LABEL[g.field]), label: t(DAILY_LABEL[g.field]), value: g.servers }))
              .sort((a, b) => b.value - a.value)}
            format={f.number}
            color={SERIES[3]}
            empty={empty}
          />
        </Panel>
        <Panel title={t("pages.botAdmin.postHours")} note={t("pages.botAdmin.postHoursNote")} className="xl:col-span-2">
          <StackedColumns
            title={t("pages.botAdmin.postHours")}
            rows={posted.hours.map((h) => ({ key: String(h.hour), values: { servers: h.servers } }))}
            series={[{ id: "servers", label: t("pages.botAdmin.serversTitle"), color: SERIES[1] }]}
            labels={hours}
            long={hours.map((h) => `${h} UTC`)}
            format={f.number}
            unitLabel={t("pages.botAdmin.serversUnit")}
            empty={empty}
            locale={locale}
            height="h-36"
          />
        </Panel>
      </div>
    </div>
  );
}
