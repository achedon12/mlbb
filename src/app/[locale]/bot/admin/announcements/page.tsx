import { Suspense } from "react";
import type { Metadata } from "next";
import { FlushButton } from "@/components/admin/actions";
import { BotWindows, DeliveryStatus, deliverySeries, windowOf } from "@/components/admin/bot-parts";
import { Kpi, Legend, RankBars, StackedColumns } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Block, Choices, Empty, Panel, Problem, Waiting } from "@/components/admin/ui";
import { CardsTable } from "@/components/cards-table";
import Link from "@/components/link";
import { Pager } from "@/components/pager";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { createT, messagesPage, type T } from "@/i18n/translations";
import { adminFormat, bucketLabels, type AdminFormat } from "@/lib/admin/format";
import { FAILURE_STATES, failureQuery, listAnnouncements, listFailures, PAGE_SIZE, POST_TYPES, subscriptions, type FailureQuery } from "@/lib/bot/admin-lists";
import { announcementStats, periodOf, relativeChange, type StatsWindow } from "@/lib/bot/stats";
import { postTypeLabel } from "@/lib/bot/type-label";
import { paging } from "@/lib/pager";

/** Bot admin panel: what was posted, where each post stands, what failed and why, and who receives what. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const PATH = "/bot/admin/announcements";

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "announcements");

export default async function BotAnnouncementsPage({ params, searchParams }: Params) {
  const { locale } = await params;
  const raw = await searchParams;
  const gate = await botAdmin(locale, raw.login === "failed");
  if (gate.state !== "admin") return gate.login;
  const t = createT(locale);
  const f = adminFormat(locale);
  const window = windowOf(raw.window);
  const query = failureQuery(raw);
  return (
    <AdminShell
      t={t}
      locale={locale}
      user={gate.user}
      panel="bot"
      section="announcements"
      lead={t("pages.botAdmin.announcementsLead")}
      window={window}
      toolbar={<BotWindows t={t} path={PATH} current={window} />}
    >
      <Suspense fallback={<Waiting t={t} />}>
        <Deliveries t={t} f={f} locale={locale} window={window} />
      </Suspense>
      <Block
        id="failures"
        title={t("pages.botAdmin.failuresTitle")}
        lead={t("pages.botAdmin.failuresLead")}
        aside={
          <Choices
            label={t("pages.botAdmin.outcome")}
            values={FAILURE_STATES}
            current={query.status}
            href={(status) => `${PATH}?${failureSearch(window, { ...query, status, page: 1 })}`}
            text={(status) => t(`pages.botAdmin.failureStates.${status}`)}
          />
        }
      >
        <Suspense key={JSON.stringify(query) + window} fallback={<Waiting t={t} tiles={0} panels={1} />}>
          <Failures t={t} f={f} window={window} query={query} />
        </Suspense>
      </Block>
      <Suspense fallback={<Waiting t={t} tiles={0} panels={1} />}>
        <Subscriptions t={t} f={f} />
      </Suspense>
      <Block id="flush" title={t("pages.botAdmin.flushTitle")} lead={t("pages.botAdmin.flushLead")}>
        <ExtendMessages messages={messagesPage(locale, ["pages.adminUI"])}>
          <FlushButton />
        </ExtendMessages>
      </Block>
    </AdminShell>
  );
}

const failureSearch = (window: StatsWindow, q: FailureQuery) =>
  new URLSearchParams({ window, status: q.status, type: q.type, ...(q.page > 1 ? { page: String(q.page) } : {}) }).toString();

async function Deliveries({ t, f, locale, window }: { t: T; f: AdminFormat; locale: Locale; window: StatsWindow }) {
  const now = new Date();
  // One after the other: the pool is small, and each runs several queries.
  const stats = await announcementStats(window, now).catch(() => null);
  const last = stats && (await listAnnouncements(15, now).catch(() => null));
  if (!stats) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const { keys, bucket } = periodOf(window, now);
  const { labels, long } = bucketLabels(keys, bucket, f, t);
  const series = deliverySeries(t);
  const tile = { changeLabel: t(`pages.botAdmin.vsPrevious.${window}`), noBase: t("pages.botAdmin.noBase"), locale };
  const title = t(`pages.botAdmin.deliveriesPerBucket.${bucket}`);
  return (
    <>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3">
          <Kpi label={t("pages.botAdmin.kpi.delivered")} value={f.tile(stats.sent)} change={relativeChange({ current: stats.sent, previous: stats.previous.sent })} {...tile} />
          <Kpi label={t("pages.botAdmin.failed")} value={f.tile(stats.failed)} change={relativeChange({ current: stats.failed, previous: stats.previous.failed })} goodWhenUp={false} {...tile} />
        </dl>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title={title}>
            <StackedColumns
              title={title}
              rows={stats.perBucket}
              series={series}
              labels={labels}
              long={long}
              format={f.number}
              unitLabel={t("pages.botAdmin.deliveriesUnit")}
              empty={t("pages.botAdmin.chartEmpty")}
              locale={locale}
            />
          </Panel>
          <Panel title={t("pages.botAdmin.byType")}>
            {stats.byType.length > 0 && <Legend series={series} className="mt-3" />}
            <RankBars
              rows={stats.byType.map((r) => ({
                id: r.type,
                label: postTypeLabel(t, r.type),
                name: postTypeLabel(t, r.type),
                value: r.sent + r.forbidden + r.failed,
                segments: series.map((s) => ({ label: s.label, value: r[s.id], color: s.color })),
              }))}
              format={f.number}
              empty={t("pages.botAdmin.chartEmpty")}
            />
          </Panel>
        </div>
      </div>
      <Block id="last" title={t("pages.botAdmin.lastAnnouncements")}>
        {!last ? (
          <Problem title={t("pages.botAdmin.databaseUnreachable")} />
        ) : last.length ? (
          <CardsTable
            caption={t("pages.botAdmin.lastAnnouncements")}
            t={t}
            rows={last}
            rowKey={(a) => String(a.id)}
            columns={[
              {
                key: "what",
                label: t("pages.botAdmin.announcement"),
                head: true,
                cell: (a) => (
                  <>
                    <span className="block">{postTypeLabel(t, a.type)}</span>
                    <span className="block break-all text-xs font-normal text-chalk-400">{a.key}</span>
                  </>
                ),
              },
              { key: "when", label: t("pages.botAdmin.detected"), cell: (a) => `${f.moment(a.createdAt)} UTC` },
              { key: "sent", label: t("pages.botAdmin.delivered"), cell: (a) => f.number(a.sent) },
              { key: "forbidden", label: t("pages.botAdmin.forbidden"), cell: (a) => <span className={a.forbidden ? "text-gold-400" : undefined}>{f.number(a.forbidden)}</span> },
              { key: "failed", label: t("pages.botAdmin.failed"), cell: (a) => <span className={a.failed ? "text-blood-400" : undefined}>{f.number(a.failed)}</span> },
              { key: "pending", label: t("pages.botAdmin.pending"), cell: (a) => f.number(a.pending) },
            ]}
          />
        ) : (
          <Empty>{t("pages.botAdmin.noAnnouncement")}</Empty>
        )}
      </Block>
    </>
  );
}

async function Failures({ t, f, window, query }: { t: T; f: AdminFormat; window: StatsWindow; query: FailureQuery }) {
  const list = await listFailures(query, periodOf(window, new Date()).since).catch(() => null);
  if (!list) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  return (
    <>
      <nav aria-label={t("pages.botAdmin.postType")} className="mb-3 flex flex-wrap gap-x-1">
        {(["all", ...POST_TYPES] as const).map((type) => (
          <Link
            key={type}
            href={`${PATH}?${failureSearch(window, { ...query, type, page: 1 })}`}
            prefetch={false}
            scroll={false}
            aria-current={type === query.type ? "true" : undefined}
            className={`inline-flex min-h-11 items-center px-2 text-sm ${type === query.type ? "font-semibold text-gold-400 underline underline-offset-8" : "text-chalk-400 hover:text-chalk-100"}`}
          >
            {type === "all" ? t("pages.botAdmin.allTypes") : postTypeLabel(t, type)}
          </Link>
        ))}
      </nav>
      {list.total ? (
        <CardsTable
          caption={t("pages.botAdmin.failuresTitle")}
          t={t}
          rows={list.rows}
          rowKey={(d) => `${d.announcement.type}-${d.announcement.key}-${d.guild.id}`}
          columns={[
            {
              key: "server",
              label: t("pages.botAdmin.server"),
              head: true,
              cell: (d) => (
                <Link href={`/bot/admin/servers/${d.guild.id}`} prefetch={false} className="inline-flex min-h-11 items-center break-words text-left font-semibold text-chalk-100 hover:text-gold-400">
                  {d.guild.name}
                </Link>
              ),
            },
            { key: "type", label: t("pages.botAdmin.announcement"), cell: (d) => postTypeLabel(t, d.announcement.type) },
            { key: "status", label: t("pages.botAdmin.outcome"), cell: (d) => <DeliveryStatus t={t} status={d.status} /> },
            { key: "error", label: t("pages.botAdmin.reason"), cell: (d) => <span className="break-words">{d.error ?? "–"}</span> },
            { key: "when", label: t("pages.botAdmin.when"), cell: (d) => `${f.moment(d.sentAt)} UTC` },
          ]}
        />
      ) : (
        <Empty good>{t("pages.botAdmin.noFailures")}</Empty>
      )}
      <Pager paging={paging(list.total, list.page, PAGE_SIZE)} href={(page) => `${PATH}?${failureSearch(window, { ...query, page })}#failures`} t={t} />
    </>
  );
}

async function Subscriptions({ t, f }: { t: T; f: AdminFormat }) {
  const rows = await subscriptions().catch(() => null);
  if (!rows) return null;
  return (
    <Panel title={t("pages.botAdmin.subscriptionsTitle")} note={t("pages.botAdmin.subscriptionsLead")}>
      <RankBars
        rows={rows
          .map((r) => ({
            id: r.type,
            label: postTypeLabel(t, r.type),
            name: postTypeLabel(t, r.type),
            value: r.servers,
            aside: r.failing ? (
              <span className="text-xs text-blood-400">
                {f.number(r.failing)} {t("pages.botAdmin.failing")}
              </span>
            ) : undefined,
          }))
          .sort((a, b) => b.value - a.value)}
        format={f.number}
        empty={t("pages.botAdmin.noServer")}
      />
    </Panel>
  );
}
