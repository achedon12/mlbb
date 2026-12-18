import type { Metadata } from "next";
import { AdminShell, siteAdminMetadata } from "@/components/admin/shell";
import { Block, Problem } from "@/components/admin/ui";
import { WeeklyReportForm } from "@/components/admin/weekly-report-form";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { createT, messagesPage } from "@/i18n/translations";
import { requireAdmin } from "@/lib/admin/access";
import { adminFormat } from "@/lib/admin/format";
import { readReportSettings, type ReportSettings } from "@/lib/admin/weekly-report-server";

/** Non-admins get the plain 404 (`requireAdmin`). The webhook address itself never reaches the page. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => siteAdminMetadata((await params).locale, "reports");

export default async function SiteReportsPage({ params }: Params) {
  const { user } = await requireAdmin();
  const { locale } = await params;
  const t = createT(locale);
  const f = adminFormat(locale);
  const settings = await readReportSettings().catch((): ReportSettings | null => null);
  return (
    <AdminShell t={t} locale={locale} user={user} panel="site" section="reports" lead={t("pages.adminUI.report.lead")}>
      <Block id="weekly-report" title={t("pages.adminUI.report.title")}>
        {!settings ? (
          <Problem title={t("pages.botAdmin.databaseUnreachable")} />
        ) : (
          <div className="max-w-2xl space-y-5">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-chalk-400">{t("pages.adminUI.report.lastWeek")}</dt>
                <dd className="font-semibold text-chalk-100">{settings.lastWeek ? f.fullDay(`${settings.lastWeek}T00:00:00Z`) : "—"}</dd>
              </div>
              <div>
                <dt className="text-chalk-400">{t("pages.adminUI.report.lastSent")}</dt>
                <dd className="font-semibold text-chalk-100">{settings.lastSentAt ? f.moment(settings.lastSentAt) : "—"}</dd>
              </div>
            </dl>
            {settings.lastError && <Problem tone="warning" title={t("pages.adminUI.report.lastError")}>{settings.lastError}</Problem>}
            <ExtendMessages messages={messagesPage(locale, ["pages.adminUI"])}>
              <WeeklyReportForm configured={settings.configured} tail={settings.tail} enabled={settings.enabled} />
            </ExtendMessages>
          </div>
        )}
      </Block>
    </AdminShell>
  );
}
