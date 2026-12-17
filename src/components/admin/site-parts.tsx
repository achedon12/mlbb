import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { RankBars, SERIES, StackedColumns } from "@/components/admin/charts";
import { Choices, Empty, Panel } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import type { T } from "@/i18n/translations";
import { bucketLabels, type AdminFormat } from "@/lib/admin/format";
import type { Row } from "@/lib/admin/matomo";
import { chartPoints, isSiteWindow, SITE_WINDOWS, type Point, type SitePeriod, type SiteWindow } from "@/lib/admin/period";
import { relativeChange } from "@/lib/bot/stats";
import { cn } from "@/lib/utils";

/** Pieces of the site's admin panel used by several of its pages. */

export const siteWindowOf = (value: string | string[] | undefined): SiteWindow => (isSiteWindow(value) ? value : "28d");

/** The period and the very days it covers, with those it is compared to. */
export function SitePeriodBar({ t, f, path, period }: { t: T; f: AdminFormat; path: string; period: SitePeriod }) {
  return (
    <div className="max-w-full">
      <Choices
        label={t("pages.botAdmin.window")}
        values={Object.keys(SITE_WINDOWS) as SiteWindow[]}
        current={period.window}
        href={(w) => `${path}?window=${w}`}
        text={(w) => t(`pages.admin.windows.${w}`)}
      />
      <p className="mt-2 text-xs text-chalk-400">
        {t("pages.admin.period", { from: f.fullDay(period.from), to: f.fullDay(period.to), previousFrom: f.fullDay(period.previousFrom), previousTo: f.fullDay(period.previousTo) })}
      </p>
    </div>
  );
}

/** What every tile of a site page shares. */
export const siteTile = (t: T, locale: Locale) => ({ changeLabel: t("pages.admin.vsPrevious"), noBase: t("pages.botAdmin.noBase"), locale });

/** Columns over the period: one a day, or one a week past a month. */
export function PeriodChart({
  t,
  f,
  locale,
  period,
  title,
  rows,
  series,
  unit,
  height,
}: {
  t: T;
  f: AdminFormat;
  locale: Locale;
  period: SitePeriod;
  title: string;
  rows: Point[];
  series: { id: string; label: string }[];
  unit: string;
  height?: string;
}) {
  const points = chartPoints(rows, period);
  const weekly = points.length < period.days;
  return (
    <Panel title={title} note={weekly ? t("pages.admin.weekly") : undefined}>
      <StackedColumns
        title={title}
        rows={points}
        series={series.map((s, i) => ({ ...s, color: SERIES[i] }))}
        {...bucketLabels(points.map((p) => p.key), weekly ? "week" : "day", f, t)}
        format={f.number}
        unitLabel={unit}
        empty={t("pages.botAdmin.chartEmpty")}
        locale={locale}
        height={height}
      />
    </Panel>
  );
}

/** A row's change, quietly: the arrow says the way, the text the size. */
export function Delta({ t, f, current, previous }: { t: T; f: AdminFormat; current: number; previous: number | null }) {
  if (previous === null) return null;
  const change = relativeChange({ current, previous });
  if (change === null) return <span className="text-xs text-chalk-500">{current ? t("pages.admin.newRow") : "–"}</span>;
  if (Math.abs(change) < 0.0005) return <span className="text-xs text-chalk-500">=</span>;
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs tabular-nums", change > 0 ? "text-azure-300" : "text-blood-400")}>
      <Icon aria-hidden className="size-3" />
      {change > 0 ? "+" : "−"}
      {f.percent(Math.abs(change))}
    </span>
  );
}

/** A Matomo report as a ranking; a report that could not be read says so in its place. */
export function ReportRanking({
  t,
  f,
  title,
  note,
  rows,
  label = (id) => id,
  color,
  className,
}: {
  t: T;
  f: AdminFormat;
  title: string;
  note?: string;
  rows: Row[] | null;
  label?: (id: string) => string;
  color?: string;
  className?: string;
}) {
  return (
    <Panel title={title} note={note} className={className}>
      {rows ? (
        <RankBars
          rows={rows.map((r) => ({ id: r.id, name: label(r.id), label: label(r.id), value: r.visits, aside: <Delta t={t} f={f} current={r.visits} previous={r.previous} /> }))}
          format={f.number}
          color={color}
          empty={t("pages.botAdmin.chartEmpty")}
        />
      ) : (
        <Empty>{t("pages.admin.matomo.partMissing")}</Empty>
      )}
    </Panel>
  );
}
