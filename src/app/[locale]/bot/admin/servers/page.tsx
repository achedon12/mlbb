import { CircleAlert, Search } from "lucide-react";
import { Suspense } from "react";
import type { Metadata } from "next";
import { LocaleBar } from "@/components/admin/bot-parts";
import { FlowColumns, Kpi } from "@/components/admin/charts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Block, Panel, Problem, Waiting } from "@/components/admin/ui";
import { GuildIcon } from "@/components/bot/dashboard-parts";
import { FIELD, LABEL, PRIMARY } from "@/components/bot/form-classes";
import { CardsTable } from "@/components/cards-table";
import Link from "@/components/link";
import { Pager } from "@/components/pager";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { adminFormat, bucketLabels, type AdminFormat } from "@/lib/admin/format";
import { listServers, PAGE_SIZE, SERVER_SORTS, SERVER_STATES, serverQuery, type ServerQuery } from "@/lib/bot/admin-lists";
import { periodOf, relativeChange, serverStats } from "@/lib/bot/stats";
import { paging } from "@/lib/pager";

/**
 * Bot admin panel: every server, searched, sorted, filtered and paged by the
 * database from what the address says (a plain form, no script), then the
 * arrivals and departures of the last 30 days.
 */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const PATH = "/bot/admin/servers";

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "servers");

export default async function BotServersPage({ params, searchParams }: Params) {
  const { locale } = await params;
  const raw = await searchParams;
  const gate = await botAdmin(locale, raw.login === "failed");
  if (gate.state !== "admin") return gate.login;
  const t = createT(locale);
  const f = adminFormat(locale);
  const query = serverQuery(raw);
  return (
    <AdminShell t={t} locale={locale} user={gate.user} panel="bot" section="servers" lead={t("pages.botAdmin.serversLead")}>
      <div>
        <form method="get" action={`/${locale}${PATH}`} role="search" className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_13rem_13rem_auto] xl:items-end">
          <label className="min-w-0">
            <span className={LABEL}>{t("pages.botAdmin.search")}</span>
            <input type="search" name="q" defaultValue={query.q} maxLength={100} autoComplete="off" placeholder={t("pages.botAdmin.searchHint")} className={`${FIELD} mt-1.5`} />
          </label>
          <label className="min-w-0">
            <span className={LABEL}>{t("pages.botAdmin.state")}</span>
            <select name="state" defaultValue={query.state} className={`${FIELD} mt-1.5`}>
              {SERVER_STATES.map((s) => (
                <option key={s} value={s}>
                  {t(`pages.botAdmin.states.${s}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className={LABEL}>{t("pages.botAdmin.sort")}</span>
            <select name="sort" defaultValue={query.sort} className={`${FIELD} mt-1.5`}>
              {SERVER_SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`pages.botAdmin.sorts.${s}`)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={`${PRIMARY} self-end`}>
            <Search aria-hidden className="size-4" />
            {t("pages.botAdmin.show")}
          </button>
        </form>
        {/* Keyed by the query: a new search shows the wait again. */}
        <Suspense key={JSON.stringify(query)} fallback={<Waiting t={t} tiles={0} panels={1} />}>
          <Servers t={t} f={f} query={query} />
        </Suspense>
      </div>
      <Suspense fallback={<Waiting t={t} tiles={3} />}>
        <Movement t={t} f={f} locale={locale} />
      </Suspense>
    </AdminShell>
  );
}

async function Servers({ t, f, query }: { t: T; f: AdminFormat; query: ServerQuery }) {
  const list = await listServers(query).catch(() => null);
  if (!list) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const pages = paging(list.total, list.page, PAGE_SIZE);
  const href = (page: number) => {
    const search = new URLSearchParams({ ...(query.q ? { q: query.q } : {}), state: query.state, sort: query.sort, ...(page > 1 ? { page: String(page) } : {}) });
    return `${PATH}?${search}`;
  };
  return (
    <>
      <p role="status" className="mb-2 text-sm text-chalk-400">
        {list.total ? t("pages.botAdmin.shown", { first: f.number(pages.first), last: f.number(pages.last), total: f.number(list.total) }) : t("pages.botAdmin.noServer")}
      </p>
      {list.total > 0 && (
        <CardsTable
          caption={t("pages.botAdmin.serversTitle")}
          t={t}
          rows={list.rows}
          rowKey={(g) => g.id}
          columns={[
            {
              key: "name",
              label: t("pages.botAdmin.server"),
              head: true,
              cell: (g) => (
                <Link href={`${PATH}/${g.id}`} prefetch={false} className="group flex min-h-11 min-w-0 items-center gap-3 text-left">
                  <GuildIcon id={g.id} icon={g.icon} name={g.name} />
                  <span className="min-w-0">
                    <span className="block break-words font-semibold text-chalk-100 group-hover:text-gold-400">{g.name}</span>
                    {g.leftAt && <span className="block text-xs font-normal text-chalk-400">{t("pages.botAdmin.leftOn", { date: f.fullDay(g.leftAt) })}</span>}
                    {g.failing && (
                      <span className="flex items-center gap-1 text-xs font-normal text-blood-400">
                        <CircleAlert aria-hidden className="size-3.5 shrink-0" />
                        {t("pages.botAdmin.settingFailing")}
                      </span>
                    )}
                  </span>
                </Link>
              ),
            },
            { key: "members", label: t("pages.botAdmin.memberCount"), cell: (g) => f.number(g.memberCount) },
            { key: "commands", label: t("pages.botAdmin.commands30"), cell: (g) => f.number(g.commands) },
            { key: "locale", label: t("pages.botAdmin.language"), cell: (g) => f.language(g.locale) },
            { key: "joined", label: t("pages.botAdmin.joinedOn"), cell: (g) => f.fullDay(g.joinedAt) },
          ]}
        />
      )}
      <Pager paging={pages} href={href} t={t} />
    </>
  );
}

async function Movement({ t, f, locale }: { t: T; f: AdminFormat; locale: Locale }) {
  const now = new Date();
  const stats = await serverStats("30d", now).catch(() => null);
  if (!stats) return null;
  const { labels, long } = bucketLabels(periodOf("30d", now).keys, "day", f, t);
  const tile = { changeLabel: t("pages.botAdmin.vsPrevious.30d"), noBase: t("pages.botAdmin.noBase"), locale };
  return (
    <Block id="movement" title={t("pages.botAdmin.movement")}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi label={t("pages.botAdmin.kpi.servers")} value={f.number(stats.active)} change={relativeChange({ current: stats.active, previous: stats.activeBefore })} {...tile} />
          <Kpi label={t("pages.botAdmin.kpi.members")} value={f.tile(stats.members.current)} change={relativeChange(stats.members)} {...tile} />
          <Kpi label={t("pages.botAdmin.joins")} value={f.number(stats.joins.current)} change={relativeChange(stats.joins)} {...tile} />
          <Kpi label={t("pages.botAdmin.leaves")} value={f.number(stats.leaves.current)} change={relativeChange(stats.leaves)} goodWhenUp={false} {...tile} />
        </dl>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title={t("pages.botAdmin.flowTitle")}>
            <FlowColumns
              title={t("pages.botAdmin.flowTitle")}
              rows={stats.flow}
              labels={labels}
              long={long}
              format={f.number}
              joinsLabel={t("pages.botAdmin.joins")}
              leavesLabel={t("pages.botAdmin.leaves")}
              empty={t("pages.botAdmin.chartEmpty")}
            />
          </Panel>
          <LocaleBar t={t} f={f} locale={locale} title={t("pages.botAdmin.serverLocales")} rows={stats.locales} />
        </div>
      </div>
    </Block>
  );
}
