import { ChevronRight, CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import { PANEL } from "@/components/admin/charts";
import { Skeleton } from "@/components/dex-states";
import Link from "@/components/link";
import type { T } from "@/i18n/translations";
import type { AdminFormat } from "@/lib/admin/format";
import type { MatomoFailure, Report } from "@/lib/admin/matomo-client";
import { cn } from "@/lib/utils";

/** Building blocks of both admin panels: sections, panels, period links, notices, waits. Server components. */

export function Block({ id, title, lead, aside, children }: { id: string; title: string; lead?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="scroll-mt-36">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="font-heading text-xl font-bold text-chalk-100 sm:text-2xl">
            {title}
          </h2>
          <div aria-hidden className="eclat mt-2 h-[3px] w-16" />
          {lead && <p className="mt-2 max-w-prose text-sm text-chalk-400">{lead}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Panel({ title, note, aside, className, children }: { title: string; note?: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(PANEL, "min-w-0", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-semibold text-chalk-100">{title}</h3>
        {aside}
      </div>
      {note && <p className="mt-1 text-sm text-chalk-400">{note}</p>}
      {children}
    </div>
  );
}

export const Empty = ({ children, good = false }: { children: React.ReactNode; good?: boolean }) => (
  <p className="mt-3 flex items-center gap-2 text-sm text-chalk-400">
    {good && <CircleCheck aria-hidden className="size-4 shrink-0 text-azure-300" />}
    {children}
  </p>
);

/** Something did not work, in the place of what it would have shown. */
export function Problem({ title, children, tone = "bad" }: { title: string; children?: React.ReactNode; tone?: "bad" | "warning" }) {
  const Icon = tone === "bad" ? CircleX : TriangleAlert;
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={cn("flex items-start gap-3 border-l-4 px-4 py-3", tone === "bad" ? "border-blood-400 bg-blood-500/10" : "border-gold-500 bg-gold-500/10")}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", tone === "bad" ? "text-blood-400" : "text-gold-400")} />
      <div className="min-w-0 text-sm leading-relaxed text-chalk-300">
        <p className="font-semibold text-chalk-100">{title}</p>
        {children}
      </div>
    </div>
  );
}

/** A choice kept in the address: the period, a filter. */
export function Choices<V extends string>({
  label,
  values,
  current,
  href,
  text,
}: {
  label: string;
  values: readonly V[];
  current: V;
  href: (value: V) => string;
  text: (value: V) => string;
}) {
  return (
    <nav aria-label={label} className="bevel-sm inline-flex max-w-full flex-wrap border border-night-700 bg-night-900/80 p-1">
      {values.map((v) => (
        <Link
          key={v}
          href={href(v)}
          prefetch={false}
          scroll={false}
          aria-current={v === current ? "true" : undefined}
          className={cn(
            "inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-sm font-semibold transition-colors lg:min-h-9",
            v === current ? "bg-gold-400 text-night-950" : "text-chalk-300 hover:text-gold-400",
          )}
        >
          {text(v)}
        </Link>
      ))}
    </nav>
  );
}

export interface AlertItem {
  id: string;
  tone: "bad" | "warning";
  text: string;
  count?: string;
  href: string;
}

/** What to look at first, each line leading to where it is dealt with. */
export function AlertList({ items, clear }: { items: AlertItem[]; clear: string }) {
  if (!items.length) {
    return (
      <p className="bevel-sm flex items-center gap-2.5 border border-night-700/70 bg-night-850/70 px-4 py-3 text-sm text-chalk-200">
        <CircleCheck aria-hidden className="size-5 shrink-0 text-azure-300" />
        {clear}
      </p>
    );
  }
  return (
    <ul className="grid gap-2 xl:grid-cols-2">
      {items.map((item) => {
        const Icon = item.tone === "bad" ? CircleX : TriangleAlert;
        return (
          <li key={item.id}>
            <Link
              href={item.href}
              prefetch={false}
              className="bevel-sm group flex min-h-12 items-center gap-3 border border-night-700/70 bg-night-850/70 px-4 py-2.5 text-sm text-chalk-100 transition-colors hover:border-gold-500/60"
            >
              <Icon aria-hidden className={cn("size-5 shrink-0", item.tone === "bad" ? "text-blood-400" : "text-gold-400")} />
              <span className="min-w-0 flex-1">{item.text}</span>
              {item.count && <span className="font-heading text-xl font-bold tabular-nums">{item.count}</span>}
              <ChevronRight aria-hidden className="size-4 shrink-0 text-chalk-500 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The place of figures on their way. */
export function Waiting({ t, tiles = 4, panels = 2 }: { t: T; tiles?: number; panels?: number }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{t("pages.admin.loading")}</span>
      {tiles > 0 && (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: tiles }, (_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      )}
      {panels > 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: panels }, (_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Matomo ───────────────────────────────────────────────────────────

/** Why the audience figures are missing, and what to do about it. */
export const MatomoProblem = ({ t, reason }: { t: T; reason: MatomoFailure }) => (
  <Problem title={t(`pages.admin.matomo.${reason}.title`)} tone={reason === "unconfigured" ? "warning" : "bad"}>
    <p>{t(`pages.admin.matomo.${reason}.text`)}</p>
  </Problem>
);

/** When the figures were read, and whether they are old ones kept while Matomo does not answer. */
export function MatomoFresh({ t, f, report }: { t: T; f: AdminFormat; report: Extract<Report<unknown>, { ok: true }> }) {
  if (report.stale) return <Problem tone="warning" title={t("pages.admin.matomo.stale", { time: f.time(report.at) })} />;
  return <p className="text-xs text-chalk-500">{t("pages.admin.matomo.readAt", { time: f.time(report.at) })}</p>;
}
