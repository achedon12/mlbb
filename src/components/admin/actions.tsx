"use client";

import { DatabaseBackup, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BrandSpinner, Flash } from "@/components/dex-states";
import { SECONDARY } from "@/components/bot/form-classes";
import { useLocale, useT } from "@/i18n/provider";
import { plural } from "@/lib/player-format";

/**
 * The actions of the bot's admin panel: the only scripts of these pages.
 * Each posts to its route, which checks everything again (origin, session,
 * admin list), then reloads the server-rendered figures.
 */

type Status = { kind: "idle" | "busy" | "ok" | "error"; text?: string };

const post = (path: string) =>
  fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", credentials: "same-origin" }).catch(() => null);

function Action({ icon, label, status, run, busy }: { icon: React.ReactNode; label: string; status: Status; run: () => void; busy: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={run} disabled={busy} className={SECONDARY}>
        {busy ? <BrandSpinner /> : icon}
        {label}
      </button>
      <span role="status" className="text-sm text-chalk-300">
        {status.kind === "ok" || status.kind === "error" ? <Flash tone={status.kind}>{status.text}</Flash> : status.text}
      </span>
    </div>
  );
}

function useAction(task: () => Promise<Status>, waiting: string) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const run = async () => {
    setStatus({ kind: "busy", text: waiting });
    const done = await task();
    setStatus(done);
    if (done.kind === "ok") startRefresh(() => router.refresh());
  };
  return { run, status, busy: status.kind === "busy" || refreshing };
}

/** "Back up now". */
export function BackupButton() {
  const t = useT();
  const action = useAction(async () => {
    const response = await post("/api/discord/admin/backup");
    if (response?.ok) return { kind: "ok", text: t("pages.adminUI.backedUp") };
    return { kind: "error", text: t(response?.status === 409 ? "pages.adminUI.backupBusy" : "pages.adminUI.backupFailed") };
  }, t("pages.adminUI.backingUp"));
  return <Action icon={<DatabaseBackup aria-hidden className="size-4" />} label={t("pages.adminUI.backup")} {...action} />;
}

/** "Post the pending announcements": detect again, then ask the bot for a round. */
export function FlushButton() {
  const t = useT();
  const locale = useLocale();
  const action = useAction(async () => {
    const response = await post("/api/discord/admin/flush");
    const data = response?.ok ? ((await response.json().catch(() => null)) as { created?: number } | null) : null;
    if (!data) return { kind: "error", text: t("pages.adminUI.flushFailed") };
    const count = data.created ?? 0;
    return { kind: "ok", text: t(`pages.adminUI.flushed.${plural(count, locale)}`, { count }) };
  }, t("pages.adminUI.flushing"));
  return <Action icon={<Send aria-hidden className="size-4" />} label={t("pages.adminUI.flush")} {...action} />;
}
