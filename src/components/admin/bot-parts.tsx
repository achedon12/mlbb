import { CircleCheck, CircleX, DatabaseBackup, TriangleAlert } from "lucide-react";
import { OTHER_COLOR, PANEL, SegmentedBar, SERIES, STATUS, type Series } from "@/components/admin/charts";
import { Choices, Empty, Panel } from "@/components/admin/ui";
import type { T } from "@/i18n/translations";
import type { AdminFormat } from "@/lib/admin/format";
import type { BotStats } from "@/lib/bot/client";
import type { LogRow } from "@/lib/bot/recent-log";
import { isWindow, OTHER, WINDOWS, type StatsWindow } from "@/lib/bot/stats";
import type { BackupFile, BackupStatus } from "@/lib/db-backup";
import { cn } from "@/lib/utils";

/** Pieces of the bot's admin panel used by several of its pages. */

export const windowOf = (value: string | string[] | undefined): StatsWindow => (typeof value === "string" && isWindow(value) ? value : "7d");

export const BotWindows = ({ t, path, current }: { t: T; path: string; current: StatsWindow }) => (
  <Choices
    label={t("pages.botAdmin.window")}
    values={Object.keys(WINDOWS) as StatsWindow[]}
    current={current}
    href={(w) => `${path}?window=${w}`}
    text={(w) => t(`pages.botAdmin.windows.${w}`)}
  />
);

export const deliverySeries = (t: T): (Series & { id: "sent" | "forbidden" | "failed" })[] => [
  { id: "sent", label: t("pages.botAdmin.delivered"), color: STATUS.good },
  { id: "forbidden", label: t("pages.botAdmin.forbidden"), color: STATUS.warning },
  { id: "failed", label: t("pages.botAdmin.failed"), color: STATUS.bad },
];

/** A delivery's outcome, in words and colour. */
export function DeliveryStatus({ t, status }: { t: T; status: string }) {
  const Icon = status === "sent" ? CircleCheck : status === "forbidden" ? TriangleAlert : CircleX;
  return (
    <span className={cn("inline-flex items-center gap-1.5", status === "sent" ? "text-chalk-200" : status === "forbidden" ? "text-gold-400" : "text-blood-400")}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {t(`pages.botAdmin.outcomes.${status === "sent" || status === "forbidden" ? status : "failed"}`)}
    </span>
  );
}

export function LocaleBar({ t, f, locale, title, rows }: { t: T; f: AdminFormat; locale: string; title: string; rows: { locale: string; count: number }[] }) {
  const top = rows.slice(0, SERIES.length);
  const rest = rows.slice(SERIES.length).reduce((n, r) => n + r.count, 0);
  return (
    <Panel title={title}>
      {rows.length ? (
        <SegmentedBar
          parts={[
            ...top.map((r, i) => ({ id: r.locale, label: f.language(r.locale), value: r.count, color: SERIES[i] })),
            ...(rest ? [{ id: OTHER, label: t("pages.botAdmin.other"), value: rest, color: OTHER_COLOR }] : []),
          ]}
          label={title}
          format={f.number}
          locale={locale}
        />
      ) : (
        <Empty>{t("pages.botAdmin.chartEmpty")}</Empty>
      )}
    </Panel>
  );
}

// ── Health ───────────────────────────────────────────────────────────

const SHARD_KEYS = new Set(["ready", "connecting", "reconnecting", "idle", "nearly", "disconnected", "waitingForGuilds", "identifying", "resuming", "unavailable"]);

/** The bot's state, asked live; with `shards`, each one's own line. */
export function Health({ t, f, health, shards = false }: { t: T; f: AdminFormat; health: BotStats | null; shards?: boolean }) {
  const state = !health ? "down" : health.shards.every((s) => s.status === "ready") ? "ok" : "degraded";
  const lamp = { ok: "bg-[#199e70]", degraded: "bg-gold-400", down: "bg-blood-500" }[state];
  const facts = health
    ? [
        [t("pages.botAdmin.uptime"), f.duration(health.uptimeSec)],
        [t("pages.botAdmin.memory"), f.megabytes(health.memoryMb)],
        [t("pages.botAdmin.guildCount"), f.number(health.guildCount)],
        [t("pages.botAdmin.shards"), f.number(health.totalShards ?? health.shards.length)],
        [t("pages.botAdmin.version"), health.version ?? "–"],
        [t("pages.botAdmin.node"), health.node ?? "–"],
      ]
    : [];
  return (
    <div className={cn(PANEL, "min-w-0")}>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-4">
          <span aria-hidden className="relative flex size-4 shrink-0">
            {state === "ok" && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-50 motion-reduce:hidden", lamp)} />}
            <span className={cn("relative size-4 rounded-full", lamp)} />
          </span>
          <div>
            <p className="text-sm text-chalk-400">{t("pages.botAdmin.healthTitle")}</p>
            <p className="font-heading text-2xl font-bold text-chalk-100 sm:text-3xl">{t(`pages.botAdmin.status.${state}`)}</p>
          </div>
        </div>
        {health && (
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 2xl:grid-cols-6">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-chalk-400">{label}</dt>
                <dd className="mt-0.5 truncate font-heading text-lg font-semibold text-chalk-100">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {!health && (
        <p role="alert" className="mt-4 text-sm text-blood-400">
          {t("pages.botAdmin.botUnreachable")}
        </p>
      )}
      {health && shards && (
        <ul className="mt-6 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
          {health.shards.map((s) => {
            const ready = s.status === "ready";
            return (
              <li key={s.id} className="bevel-sm border border-night-700/80 bg-night-900/70 px-3 py-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-chalk-100">{t("pages.botAdmin.shard", { id: s.id })}</span>
                  <span className={cn("flex items-center gap-1.5 text-xs", ready ? "text-chalk-300" : "text-gold-400")}>
                    {ready ? <CircleCheck aria-hidden className="size-3.5 text-azure-300" /> : <TriangleAlert aria-hidden className="size-3.5" />}
                    {t(`pages.botAdmin.shardStatus.${SHARD_KEYS.has(s.status) ? s.status : "unknown"}`)}
                  </span>
                </div>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-chalk-400">
                  {[
                    [t("pages.botAdmin.ping"), s.ping === null ? t("pages.botAdmin.pingUnknown") : f.ms(s.ping)],
                    [t("pages.botAdmin.serversTitle"), f.number(s.guilds)],
                    ...(s.memoryMb !== undefined ? [[t("pages.botAdmin.memory"), f.megabytes(s.memoryMb)]] : []),
                    ...(s.uptimeSec !== undefined ? [[t("pages.botAdmin.uptime"), f.duration(s.uptimeSec)]] : []),
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-1.5">
                      <dt>{label}</dt>
                      <dd className="tabular-nums text-chalk-200">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Log and backups ──────────────────────────────────────────────────

export function Logs({ t, f, rows }: { t: T; f: AdminFormat; rows: LogRow[] }) {
  return (
    <Panel title={t("pages.botAdmin.logsTitle")} note={t("pages.botAdmin.logsLead")}>
      {rows.length ? (
        <ol className="mt-3 divide-y divide-night-700/70 text-sm">
          {rows.map((r, i) => (
            <li key={`${r.t}-${i}`} className="flex items-start gap-3 py-2.5">
              {r.level === "error" ? (
                <CircleX role="img" aria-label={t("pages.botAdmin.levels.error")} className="mt-0.5 size-4 shrink-0 text-blood-400" />
              ) : (
                <TriangleAlert role="img" aria-label={t("pages.botAdmin.levels.warning")} className="mt-0.5 size-4 shrink-0 text-gold-400" />
              )}
              <span className="min-w-0 flex-1 break-words text-chalk-200">
                {r.message}
                <time dateTime={r.t} className="block text-xs tabular-nums text-chalk-500">
                  {f.moment(r.t)} UTC
                </time>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <Empty good>{t("pages.botAdmin.logsEmpty")}</Empty>
      )}
    </Panel>
  );
}

export function Backups({ t, f, files, status, action }: { t: T; f: AdminFormat; files: BackupFile[]; status: BackupStatus | null; action: React.ReactNode }) {
  const trigger = status && t(`pages.botAdmin.backupTrigger.${status.trigger}`);
  return (
    <Panel title={t("pages.botAdmin.backupsTitle")} note={t("pages.botAdmin.backupsLead")}>
      {status && (
        <p className={cn("mt-3 flex items-start gap-2 text-sm", status.ok ? "text-chalk-300" : "text-blood-400")}>
          {status.ok ? <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-azure-300" /> : <CircleX aria-hidden className="mt-0.5 size-4 shrink-0" />}
          <span className="min-w-0 break-words">
            {status.ok
              ? t("pages.botAdmin.lastBackupOk", { when: `${f.moment(status.at)} UTC`, duration: f.decimal(status.durationMs / 1000), trigger: trigger! })
              : t("pages.botAdmin.lastBackupFailed", { when: `${f.moment(status.at)} UTC`, trigger: trigger!, error: status.error ?? "" })}
          </span>
        </p>
      )}
      {files.length ? (
        <ul className="mt-4 divide-y divide-night-700/70 text-sm">
          {files.map((file, i) => (
            <li key={file.name} className="flex items-center gap-3 py-2.5">
              <DatabaseBackup aria-hidden className={cn("size-4 shrink-0", i === 0 ? "text-gold-400" : "text-chalk-500")} />
              <span className="min-w-0 flex-1">
                <span className="block break-all text-chalk-100">{file.name}</span>
                <span className="block text-xs text-chalk-500">{f.moment(file.createdAt)} UTC</span>
              </span>
              <span className="shrink-0 tabular-nums text-chalk-300">{f.bytes(file.size)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{t("pages.botAdmin.backupsEmpty")}</Empty>
      )}
      <div className="mt-4">{action}</div>
    </Panel>
  );
}

