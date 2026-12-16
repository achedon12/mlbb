import { Suspense } from "react";
import type { Metadata } from "next";
import { BackupButton } from "@/components/admin/actions";
import { Backups, Health, Logs } from "@/components/admin/bot-parts";
import { AdminShell, botAdmin, botAdminMetadata } from "@/components/admin/shell";
import { Problem, Waiting } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { createT, messagesPage, type T } from "@/i18n/translations";
import { adminFormat, type AdminFormat } from "@/lib/admin/format";
import { botStats, type BotStats } from "@/lib/bot/client";
import type { BotConfig } from "@/lib/bot/config";
import { recentLogRows, type LogRow } from "@/lib/bot/recent-log";
import { listBackups, readStatus } from "@/lib/db-backup";

/** Bot admin panel: the process and its shards, the recent log, the database's backups. */
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => botAdminMetadata((await params).locale, "system");

export default async function BotSystemPage({ params, searchParams }: Params) {
  const { locale } = await params;
  const gate = await botAdmin(locale, (await searchParams).login === "failed");
  if (gate.state !== "admin") return gate.login;
  const t = createT(locale);
  const f = adminFormat(locale);
  return (
    <AdminShell t={t} locale={locale} user={gate.user} panel="bot" section="system" lead={t("pages.botAdmin.systemLead")}>
      <Suspense fallback={<Waiting t={t} tiles={0} panels={1} />}>
        <LiveHealth t={t} f={f} config={gate.config} />
      </Suspense>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Suspense fallback={<Waiting t={t} tiles={0} panels={1} />}>
          <BackupPanel
            t={t}
            f={f}
            action={
              <ExtendMessages messages={messagesPage(locale, ["pages.adminUI"])}>
                <BackupButton />
              </ExtendMessages>
            }
          />
        </Suspense>
        <Suspense fallback={<Waiting t={t} tiles={0} panels={1} />}>
          <RecentLog t={t} f={f} />
        </Suspense>
      </div>
    </AdminShell>
  );
}

const LiveHealth = async ({ t, f, config }: { t: T; f: AdminFormat; config: BotConfig }) => (
  <Health t={t} f={f} health={await botStats(config).catch((): BotStats | null => null)} shards />
);

async function BackupPanel({ t, f, action }: { t: T; f: AdminFormat; action: React.ReactNode }) {
  const [files, status] = await Promise.all([listBackups().catch(() => null), readStatus()]);
  if (!files) return <Problem title={t("pages.botAdmin.backupsUnreadable")} />;
  return <Backups t={t} f={f} files={files} status={status} action={action} />;
}

const RecentLog = async ({ t, f }: { t: T; f: AdminFormat }) => <Logs t={t} f={f} rows={await recentLogRows().catch((): LogRow[] => [])} />;
