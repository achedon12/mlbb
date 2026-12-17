import { Suspense } from "react";
import type { Metadata } from "next";
import { Kpi, RankBars, SegmentedBar, SERIES } from "@/components/admin/charts";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { PeriodChart, SitePeriodBar, siteTile, siteWindowOf } from "@/components/admin/site-parts";
import { Block, Empty, Panel, Problem, Waiting } from "@/components/admin/ui";
import { ActionLink } from "@/components/ui";
import names from "@/data/game/names.json";
import type { Locale } from "@/i18n/config";
import { createT, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { sitePeriod, type SitePeriod } from "@/lib/admin/period";
import { buildFigures, communityFigures, moderationFigures, notificationFigures } from "@/lib/admin/site-stats";
import { relativeChange } from "@/lib/bot/stats";

/** Site admin panel: accounts, forum, builds, notifications. Counts only, nobody is named. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "community");

export default async function SiteCommunityPage({ params, searchParams }: Params) {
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
      section="community"
      window={period.window}
      toolbar={<SitePeriodBar t={t} f={f} path="/account/admin/community" period={period} />}
    >
      <Suspense fallback={<Waiting t={t} />}>
        <Accounts {...common} />
      </Suspense>
      <Suspense fallback={<Waiting t={t} tiles={2} panels={1} />}>
        <Builds {...common} />
      </Suspense>
      <Suspense fallback={<Waiting t={t} tiles={2} panels={1} />}>
        <Notifications {...common} />
      </Suspense>
    </AdminShell>
  );
}

type Common = { t: T; f: AdminFormat; locale: Locale; period: SitePeriod };

/** Figures that are a state, not a movement: one line each. */
const Facts = ({ rows }: { rows: [string, string][] }) => (
  <dl className="mt-3 text-sm">
    {rows.map(([label, value]) => (
      <div key={label} className="flex items-baseline justify-between gap-3 border-b border-night-700/60 py-2.5 last:border-0">
        <dt className="text-chalk-300">{label}</dt>
        <dd className="font-semibold tabular-nums text-chalk-100">{value}</dd>
      </div>
    ))}
  </dl>
);

async function Accounts({ t, f, locale, period }: Common) {
  // One after the other: the database pool is small.
  const figures = await communityFigures(period).catch(() => null);
  const queue = figures && (await moderationFigures().catch(() => null));
  if (!figures) return <Problem title={t("pages.botAdmin.databaseUnreachable")} />;
  const { accounts, sync, optIns, forum, cards, accountDays, forumDays } = figures;
  const tile = siteTile(t, locale);
  return (
    <>
      <Block id="accounts" title={t("pages.admin.accounts")}>
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label={t("pages.admin.newAccounts")} value={f.number(accounts.current)} change={relativeChange(accounts)} {...tile} />
            <Kpi label={t("pages.admin.totalAccounts")} value={f.tile(accounts.total)} changeLabel={t("pages.admin.allTime")} locale={locale} />
            <Kpi label={t("pages.admin.newSyncs")} value={f.number(sync.current)} change={relativeChange(sync)} {...tile} />
            <Kpi label={t("pages.admin.activeSyncs")} value={f.number(sync.active)} changeLabel={t("pages.admin.ofTotal", { total: f.number(sync.total) })} locale={locale} />
          </dl>
          <PeriodChart t={t} f={f} locale={locale} period={period} title={t("pages.admin.accountsOverTime")} rows={accountDays} series={[{ id: "accounts", label: t("pages.admin.newAccounts") }]} unit={t("pages.admin.accountsUnit")} />
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Panel title={t("pages.admin.byLogin")}>
              {accounts.total ? (
                <SegmentedBar
                  label={t("pages.admin.byLogin")}
                  parts={[
                    { id: "game", label: t("pages.admin.gameLogin"), value: accounts.game, color: SERIES[0] },
                    { id: "discord", label: "Discord", value: accounts.discord, color: SERIES[1] },
                  ]}
                  format={f.number}
                  locale={locale}
                />
              ) : (
                <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
              )}
            </Panel>
            <Panel title={t("pages.admin.today")}>
              <Facts
                rows={[
                  [t("pages.admin.linked"), f.number(accounts.linked)],
                  [t("pages.admin.publicProfiles"), f.number(optIns.profiles)],
                  [t("pages.admin.collections"), f.number(optIns.collections)],
                  [t("pages.admin.discordCards"), f.number(optIns.discordCards)],
                ]}
              />
            </Panel>
          </div>
        </div>
      </Block>
      <Block id="forum" title={t("pages.admin.forum")} aside={<ActionLink href="/community/moderation">{t("pages.admin.moderation")}</ActionLink>}>
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label={t("pages.admin.newThreads")} value={f.number(forum.threads.current)} change={relativeChange(forum.threads)} {...tile} />
            <Kpi label={t("pages.admin.newReplies")} value={f.number(forum.replies.current)} change={relativeChange(forum.replies)} {...tile} />
            <Kpi label={t("pages.admin.newVotes")} value={f.number(forum.votes.current)} change={relativeChange(forum.votes)} {...tile} />
            <Kpi label={t("pages.admin.teammateCards")} value={f.number(cards)} changeLabel={t("pages.admin.onlineNow")} locale={locale} />
          </dl>
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <PeriodChart
              t={t}
              f={f}
              locale={locale}
              period={period}
              title={t("pages.admin.forumOverTime")}
              rows={forumDays}
              series={[
                { id: "threads", label: t("pages.admin.threads") },
                { id: "replies", label: t("pages.admin.replies") },
              ]}
              unit={t("pages.admin.messagesUnit")}
            />
            <Panel title={t("pages.admin.today")}>
              <Facts
                rows={[
                  [t("pages.admin.threads"), f.number(forum.threads.total)],
                  [t("pages.admin.replies"), f.number(forum.replies.total)],
                  [t("pages.admin.banned"), f.number(accounts.banned)],
                  ...(queue
                    ? ([
                        [t("pages.admin.openReports"), f.number(queue.reports)],
                        [t("pages.admin.openDataReports"), f.number(queue.dataReports)],
                      ] as [string, string][])
                    : []),
                ]}
              />
            </Panel>
          </div>
        </div>
      </Block>
    </>
  );
}

async function Builds({ t, f, locale, period }: Common) {
  const figures = await buildFigures(period).catch(() => null);
  if (!figures) return <Problem title={t("pages.admin.filesUnreadable")} />;
  const tile = siteTile(t, locale);
  return (
    <Block id="builds" title={t("pages.admin.builds")}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi label={t("pages.admin.newBuilds")} value={f.number(figures.builds.current)} change={relativeChange(figures.builds)} {...tile} />
          <Kpi label={t("pages.admin.totalBuilds")} value={f.number(figures.builds.total)} changeLabel={t("pages.admin.onlineNow")} locale={locale} />
          <Kpi label={t("pages.admin.buildVotes")} value={f.number(figures.votes.current)} change={relativeChange(figures.votes)} {...tile} />
          <Kpi label={t("pages.admin.totalVotes")} value={f.number(figures.votes.total)} changeLabel={t("pages.admin.allTime")} locale={locale} />
        </dl>
        <Panel title={t("pages.admin.buildHeroes")}>
          <RankBars
            rows={figures.heroes.map((h) => {
              const name = (names as Record<string, string>)[h.slug] ?? h.slug;
              return { id: h.slug, name, label: name, value: h.count };
            })}
            format={f.number}
            color={SERIES[1]}
            empty={t("pages.botAdmin.chartEmpty")}
          />
        </Panel>
      </div>
    </Block>
  );
}

async function Notifications({ t, f, locale, period }: Common) {
  const figures = await notificationFigures(period).catch(() => null);
  if (!figures) return <Problem title={t("pages.admin.filesUnreadable")} />;
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <Block id="notifications" title={t("pages.admin.notifications")}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          <Kpi label={t("pages.admin.newSubscribers")} value={f.number(figures.subscribers.current)} change={relativeChange(figures.subscribers)} {...siteTile(t, locale)} />
          <Kpi label={t("pages.admin.subscribers")} value={f.number(figures.subscribers.total)} changeLabel={t("pages.admin.onlineNow")} locale={locale} />
          <Kpi className="max-xl:col-span-2" label={t("pages.admin.reminders")} value={f.number(figures.reminders)} changeLabel={t("pages.admin.waiting")} locale={locale} />
        </dl>
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title={t("pages.admin.subscriberLocales")}>
            <RankBars rows={figures.locales.map((l) => ({ id: l.locale, name: f.language(l.locale), label: f.language(l.locale), value: l.count }))} format={f.number} empty={t("pages.botAdmin.chartEmpty")} />
          </Panel>
          <Panel title={t("pages.admin.reminderMonths")}>
            <RankBars
              rows={figures.months.map((m) => {
                const name = /^\d{4}-\d{2}$/.test(m.month) ? month.format(new Date(`${m.month}-01T00:00:00Z`)) : m.month;
                return { id: m.month, name, label: name, value: m.count };
              })}
              format={f.number}
              color={SERIES[1]}
              empty={t("pages.botAdmin.chartEmpty")}
            />
          </Panel>
        </div>
      </div>
    </Block>
  );
}
