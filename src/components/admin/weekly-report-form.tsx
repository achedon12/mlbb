"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Save, Send, Trash2, Webhook } from "lucide-react";
import { BrandSpinner, Flash } from "@/components/dex-states";
import { FIELD, HELP, LABEL, PRIMARY, SECONDARY } from "@/components/bot/form-classes";
import { useT } from "@/i18n/provider";

/**
 * The weekly report's settings. The saved address is never sent here: only its last characters (`tail`). The
 * route re-checks origin, session and the admin list on each action.
 */

type Action = "save" | "clear" | "test" | "send";
type Status = { kind: "idle" | "busy" | "ok" | "error"; text?: string };

/** Same pattern the route accepts; the route decides. */
const LOOKS_LIKE = "https://(ptb\\.|canary\\.)?discord(app)?\\.com/api/(v\\d+/)?webhooks/.+";

export function WeeklyReportForm({ configured, tail, enabled }: { configured: boolean; tail: string | null; enabled: boolean }) {
  const t = useT();
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [url, setUrl] = useState("");
  const [on, setOn] = useState(enabled);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "busy" || refreshing;

  async function run(action: Action) {
    setStatus({ kind: "busy", text: t(`pages.adminUI.report.busy.${action}`) });
    const body = action === "save" ? { action, enabled: on, ...(url.trim() ? { url: url.trim() } : {}) } : { action };
    const response = await fetch("/api/discord/admin/weekly-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
    }).catch(() => null);
    if (response?.ok) {
      setStatus({ kind: "ok", text: t(`pages.adminUI.report.done.${action}`) });
      if (action === "save" || action === "clear") setUrl("");
      startRefresh(() => router.refresh());
      return;
    }
    const error = ((await response?.json().catch(() => null)) as { error?: string } | null)?.error;
    const key = error === "invalid webhook" ? "invalid" : error === "no webhook" ? "missing" : error === "already running" ? "running" : "failed";
    setStatus({ kind: "error", text: t(`pages.adminUI.report.errors.${key}`) });
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run("save");
      }}
    >
      <p className="flex items-center gap-2 text-sm text-chalk-300">
        <Webhook aria-hidden className="size-4 shrink-0 text-gold-400" />
        {configured && tail ? t("pages.adminUI.report.saved", { tail }) : t("pages.adminUI.report.none")}
      </p>
      <div>
        <label htmlFor="report-webhook" className={LABEL}>
          {t(configured ? "pages.adminUI.report.replace" : "pages.adminUI.report.url")}
        </label>
        <input
          id="report-webhook"
          name="webhook"
          type="password"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          pattern={LOOKS_LIKE}
          maxLength={300}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://discord.com/api/webhooks/…"
          aria-describedby="report-webhook-help"
          className={`${FIELD} mt-1.5`}
        />
        <p id="report-webhook-help" className={`${HELP} mt-1.5`}>
          {t("pages.adminUI.report.help")}
        </p>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm text-chalk-200">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="size-5 accent-gold-400" />
        {t("pages.adminUI.report.enabled")}
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={PRIMARY}>
          <Save aria-hidden className="size-4" />
          {t("pages.adminUI.report.save")}
        </button>
        <button type="button" disabled={busy || !configured} onClick={() => void run("test")} className={SECONDARY}>
          <Webhook aria-hidden className="size-4" />
          {t("pages.adminUI.report.test")}
        </button>
        <button type="button" disabled={busy || !configured} onClick={() => void run("send")} className={SECONDARY}>
          <Send aria-hidden className="size-4" />
          {t("pages.adminUI.report.send")}
        </button>
        <button type="button" disabled={busy || !configured} onClick={() => void run("clear")} className={SECONDARY}>
          <Trash2 aria-hidden className="size-4" />
          {t("pages.adminUI.report.clear")}
        </button>
      </div>
      <p role="status" className="min-h-5 text-sm text-chalk-300">
        {status.kind === "busy" && <BrandSpinner />}
        {status.kind === "ok" || status.kind === "error" ? <Flash tone={status.kind}>{status.text}</Flash> : status.text}
      </p>
    </form>
  );
}
