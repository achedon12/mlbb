import { CircleAlert, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeliveryStatus } from "@/components/admin/bot-parts";
import { PANEL, SERIES, StackedColumns } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Block, Empty, Panel, Problem, Waiting } from "@/components/admin/ui";
import { GuildIcon } from "@/components/bot/dashboard-parts";
import { CardsTable } from "@/components/cards-table";
import Link from "@/components/link";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { adminFormat, bucketLabels } from "@/lib/admin/format";
import { serverDetail, type ServerDetail } from "@/lib/bot/admin-lists";
import { guildChannels } from "@/lib/bot/client";
import type { BotConfig } from "@/lib/bot/config";
import { ANNOUNCEMENT_TYPES, DAILY_CHANNEL_FIELDS, GREETING_KINDS } from "@/lib/bot/kinds";
import { DAILY_LABEL, gameLabel, postTypeLabel } from "@/lib/bot/type-label";

/**
 * Bot admin panel, one server: what it turned on, where it fails, what it
 * runs. Its settings are changed on its dashboard. The channels' names
 * are asked live to the bot; without it, their ids are shown.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale; id: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "servers");

export default async function BotServerPage({ params }: Params) {
  const { locale, id } = await params;
  const gate = await botAdmin(locale, false);
  if (gate.state !== "admin") return gate.login;
  const t = createT(locale);
  const f = adminFormat(locale);
  const detail = await serverDetail(id).catch(() => "unreachable" as const);
  if (detail === null) notFound();
  const shell = { t, locale, user: gate.user, panel: "bot", section: "servers", back: { href: "/bot/admin/servers", label: t("pages.botAdmin.allServers") } } as const;
  if (detail === "unreachable") {
    return (
      <AdminShell {...shell}>
        <Problem title={t("pages.botAdmin.databaseUnreachable")} />
      </AdminShell>
    );
  }

  const { guild } = detail;
  const { labels, long } = bucketLabels(detail.days.map((d) => d.key), "day", f, t);
  const total = detail.commands.reduce((n, c) => n + c.count, 0);
  return (
    <AdminShell {...shell} title={guild.name}>
      <div className={`${PANEL} flex flex-col gap-5 sm:flex-row sm:items-center`}>
        <GuildIcon id={guild.id} icon={guild.icon} name={guild.name} size="lg" />
        <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
          {[
            [t("pages.botAdmin.serverId"), guild.id],
            [t("pages.botAdmin.memberCount"), f.number(guild.memberCount)],
            [t("pages.botAdmin.joinedOn"), f.fullDay(guild.joinedAt)],
            [t("pages.botAdmin.state"), guild.leftAt ? t("pages.botAdmin.leftOn", { date: f.fullDay(guild.leftAt) }) : t("pages.botAdmin.present")],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-chalk-400">{label}</dt>
              <dd className="mt-0.5 break-words font-semibold tabular-nums text-chalk-100">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Block id="settings" title={t("pages.botAdmin.settings")} lead={t("pages.botAdmin.settingsLead")}>
        <Link
          href={`/bot/dashboard/${guild.id}`}
          prefetch={false}
          className="bevel-sm mb-4 inline-flex min-h-11 items-center gap-2 border border-gold-500/70 bg-gold-500/15 px-4 text-sm font-semibold text-gold-400 transition-colors hover:bg-gold-500/25"
        >
          <SlidersHorizontal aria-hidden className="size-4 shrink-0" />
          {t("pages.botAdmin.editSettings")}
        </Link>
        <Suspense fallback={<Waiting t={t} tiles={0} panels={1} />}>
          <Settings t={t} detail={detail} config={gate.config} />
        </Suspense>
      </Block>

      <Block id="use" title={t("pages.botAdmin.use30")}>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title={t("pages.botAdmin.perBucket.day")}>
            <StackedColumns
              title={t("pages.botAdmin.perBucket.day")}
              rows={detail.days}
              series={[{ id: "commands", label: t("pages.botAdmin.commandsUnit"), color: SERIES[0] }]}
              labels={labels}
              long={long}
              format={f.number}
              unitLabel={t("pages.botAdmin.commandsUnit")}
              empty={t("pages.botAdmin.chartEmpty")}
              locale={locale}
            />
          </Panel>
          <Panel title={t("pages.botAdmin.dailyTitle")}>
            {detail.games.length ? (
              <CardsTable
                className="mt-3"
                cards={false}
                caption={t("pages.botAdmin.dailyTitle")}
                t={t}
                rows={detail.games}
                rowKey={(g) => g.game}
                columns={[
                  { key: "game", label: t("pages.botAdmin.game"), head: true, cell: (g) => gameLabel(t, g.game) },
                  { key: "players", label: t("pages.botAdmin.playersLabel"), cell: (g) => f.number(g.players) },
                  { key: "results", label: t("pages.botAdmin.results"), cell: (g) => f.number(g.results) },
                ]}
              />
            ) : (
              <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
            )}
          </Panel>
          <Panel title={t("pages.botAdmin.topCommands")} className="xl:col-span-2">
            {total ? (
              <CardsTable
                className="mt-3"
                caption={t("pages.botAdmin.topCommands")}
                t={t}
                rows={detail.commands}
                rowKey={(c) => c.command}
                columns={[
                  { key: "command", label: t("pages.botAdmin.command"), head: true, cell: (c) => <span className="font-semibold text-gold-400">/{c.command}</span> },
                  { key: "count", label: t("pages.botAdmin.runs"), cell: (c) => f.number(c.count) },
                  { key: "errors", label: t("pages.botAdmin.failed"), cell: (c) => <span className={c.errors ? "text-blood-400" : undefined}>{f.number(c.errors)}</span> },
                  { key: "p95", label: t("pages.botAdmin.kpi.p95"), cell: (c) => f.ms(c.p95) },
                ]}
              />
            ) : (
              <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
            )}
          </Panel>
        </div>
      </Block>

      <Block id="deliveries" title={t("pages.botAdmin.lastDeliveries")}>
        {detail.deliveries.length ? (
          <CardsTable
            caption={t("pages.botAdmin.lastDeliveries")}
            t={t}
            rows={detail.deliveries}
            rowKey={(d, i) => `${d.announcement.type}-${d.announcement.key}-${i}`}
            columns={[
              { key: "what", label: t("pages.botAdmin.announcement"), head: true, cell: (d) => <Announced t={t} type={d.announcement.type} id={d.announcement.key} /> },
              { key: "status", label: t("pages.botAdmin.outcome"), cell: (d) => <DeliveryStatus t={t} status={d.status} /> },
              { key: "error", label: t("pages.botAdmin.reason"), cell: (d) => <span className="break-words">{d.error ?? "–"}</span> },
              { key: "when", label: t("pages.botAdmin.when"), cell: (d) => `${f.moment(d.sentAt)} UTC` },
            ]}
          />
        ) : (
          <Empty>{t("pages.botAdmin.noDelivery")}</Empty>
        )}
      </Block>
    </AdminShell>
  );
}

const Announced = ({ t, type, id }: { t: T; type: string; id: string }) => (
  <span className="min-w-0">
    <span className="block">{postTypeLabel(t, type)}</span>
    <span className="block break-all text-xs font-normal text-chalk-400">{id}</span>
  </span>
);

async function Settings({ t, detail, config }: { t: T; detail: ServerDetail; config: BotConfig }) {
  const { guild } = detail;
  const s = guild.settings;
  const lists = guild.leftAt ? null : await guildChannels(config, guild.id).catch(() => null);
  const names = new Map(lists?.channels.map((c) => [c.id, `#${c.name}`]));
  const channel = (id: string | null | undefined) => (id ? (names.get(id) ?? (lists ? t("pages.botAdmin.channelGone") : id)) : null);
  const count = (n: number) => (n ? String(n) : null);
  const rows: { id: string; label: string; value: string | null; failing?: boolean }[] = [
    ...ANNOUNCEMENT_TYPES.map((type) => ({ id: type, label: postTypeLabel(t, type), value: channel(s?.[`${type}ChannelId`]), failing: s?.[`${type}Failing`] })),
    {
      id: "botUpdates",
      label: postTypeLabel(t, "botUpdates"),
      value: s?.botUpdatesOff ? null : (channel(s?.botUpdatesChannelId) ?? t("pages.botAdmin.defaultChannel")),
    },
    ...DAILY_CHANNEL_FIELDS.map((field) => ({ id: field, label: t(DAILY_LABEL[field]), value: channel(s?.[field]) })),
    ...GREETING_KINDS.map((kind) => ({ id: kind, label: t(`pages.botAdmin.features.${kind}`), value: channel(s?.[`${kind}ChannelId`]), failing: s?.[`${kind}Failing`] })),
    {
      id: "autoRoles",
      label: t("pages.botAdmin.features.autoRoles"),
      value: count((s?.autoRoleIds.length ?? 0) + (s?.botAutoRoleIds.length ?? 0)),
      failing: s?.autoRoleFailing,
    },
    { id: "roleMenus", label: t("pages.botAdmin.features.roleMenus"), value: count(guild._count.roleMenus) },
    { id: "tempVoice", label: t("pages.botAdmin.features.tempVoice"), value: count(guild._count.tempVoiceHubs) },
  ];
  return (
    <>
      {!lists && !guild.leftAt && <p className="mb-3 text-sm text-gold-400">{t("pages.botAdmin.namesUnavailable")}</p>}
      <dl className={`${PANEL} grid gap-x-8 sm:grid-cols-2 2xl:grid-cols-3`}>
        {rows.map((r) => (
          <div key={r.id} className="flex min-w-0 items-baseline justify-between gap-3 border-b border-night-700/60 py-2.5 text-sm">
            <dt className="min-w-0 text-chalk-300">{r.label}</dt>
            <dd className="min-w-0 text-right">
              {r.failing && (
                <span className="mr-2 inline-flex items-center gap-1 text-blood-400">
                  <CircleAlert aria-hidden className="size-3.5 shrink-0 self-center" />
                  {t("pages.botAdmin.failing")}
                </span>
              )}
              <span className={r.value ? "break-words font-semibold text-chalk-100" : "text-chalk-500"}>{r.value ?? t("pages.botAdmin.off")}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
