import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { ErrorResolveButton } from "@/components/admin/error-resolve";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { Block, Choices, Empty, Problem } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { createT, messagesPage, type T } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { ERROR_SOURCES, ERROR_STATUSES, errorFilters, type ErrorSource, type ErrorStatus } from "@/lib/admin/errors";
import { listErrorGroups, type ErrorGroupRow } from "@/lib/admin/errors-server";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";

/** Non-admins get the plain 404 (`requireAdmin`). Filters live in the address; a row opens on its last context. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "errors");

const SAMPLE = "max-h-96 overflow-auto whitespace-pre-wrap break-words bg-night-950/80 p-3 font-mono text-xs leading-relaxed text-chalk-300";
const SOURCE_CHOICES = ["all", ...ERROR_SOURCES] as const;

export default async function SiteErrorsPage({ params, searchParams }: Params) {
  const { user } = await requireAdmin();
  const { locale } = await params;
  const t = createT(locale);
  const f = adminFormat(locale);
  const filter = errorFilters(await searchParams);
  const href = (change: Partial<typeof filter>) => {
    const next = { ...filter, ...change };
    return `/account/admin/errors?source=${next.source}&status=${next.status}`;
  };
  const list = await listErrorGroups(filter).catch(() => null);
  return (
    <AdminShell
      t={t}
      locale={locale}
      user={user}
      panel="site"
      section="errors"
      lead={t("pages.adminUI.errors.lead")}
      toolbar={
        <div className="flex flex-wrap gap-2">
          <Choices<ErrorSource | "all">
            label={t("pages.adminUI.errors.filters.source")}
            values={SOURCE_CHOICES}
            current={filter.source}
            href={(source) => href({ source })}
            text={(source) => t(`pages.adminUI.errors.sources.${source}`)}
          />
          <Choices<ErrorStatus>
            label={t("pages.adminUI.errors.filters.status")}
            values={ERROR_STATUSES}
            current={filter.status}
            href={(status) => href({ status })}
            text={(status) => t(`pages.adminUI.errors.statuses.${status}`)}
          />
        </div>
      }
    >
      <Block
        id="error-groups"
        title={t("pages.admin.nav.site.errors")}
        lead={list ? t("pages.adminUI.errors.shown", { shown: f.number(list.rows.length), total: f.number(list.total) }) : undefined}
      >
        {!list ? (
          <Problem title={t("pages.botAdmin.databaseUnreachable")} />
        ) : !list.rows.length ? (
          <Empty good>{t("pages.adminUI.errors.none")}</Empty>
        ) : (
          <ExtendMessages messages={messagesPage(locale, ["pages.adminUI"])}>
            <ul className="space-y-2">
              {list.rows.map((row) => (
                <ErrorRow key={row.id} row={row} t={t} f={f} />
              ))}
            </ul>
          </ExtendMessages>
        )}
      </Block>
    </AdminShell>
  );
}

function ErrorRow({ row, t, f }: { row: ErrorGroupRow; t: T; f: AdminFormat }) {
  // The stack on its own lines, the rest of the context as JSON.
  const { stack, ...context } = (row.sample && typeof row.sample === "object" && !Array.isArray(row.sample) ? row.sample : { value: row.sample }) as Record<string, unknown>;
  const source = (ERROR_SOURCES as readonly string[]).includes(row.source) ? (row.source as ErrorSource) : "server";
  return (
    <li>
      <details className="bevel group border border-night-700/70 bg-night-850/70">
        <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden className="mt-0.5 size-4 shrink-0 text-chalk-500 transition-transform group-open:rotate-90" />
          <div className="min-w-0 flex-1">
            <p className="break-words font-mono text-sm text-chalk-100">{row.message}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-chalk-400">
              <span className="font-semibold text-chalk-300">{t(`pages.adminUI.errors.sources.${source}`)}</span>
              <span>
                {t("pages.adminUI.errors.firstSeen")} {f.moment(row.firstSeen)}
              </span>
              <span>
                {t("pages.adminUI.errors.lastSeen")} {f.moment(row.lastSeen)}
              </span>
              <span className={row.resolvedAt ? "text-azure-300" : "text-gold-400"}>
                {row.resolvedAt ? t("pages.adminUI.errors.resolvedOn", { date: f.moment(row.resolvedAt) }) : t("pages.adminUI.errors.open")}
              </span>
            </p>
          </div>
          <span className="shrink-0 text-right">
            <span className="block font-heading text-xl font-bold tabular-nums text-chalk-100">{f.number(row.count)}</span>
            <span className="block text-xs text-chalk-400">{t("pages.adminUI.errors.count")}</span>
          </span>
        </summary>
        <div className="space-y-3 border-t border-night-700/70 px-4 py-3">
          <p className="text-sm font-semibold text-chalk-200">{t("pages.adminUI.errors.details")}</p>
          {typeof stack === "string" && <pre className={SAMPLE}>{stack}</pre>}
          <pre className={SAMPLE}>{JSON.stringify(context, null, 2)}</pre>
          <ErrorResolveButton id={row.id} resolved={Boolean(row.resolvedAt)} />
        </div>
      </details>
    </li>
  );
}
