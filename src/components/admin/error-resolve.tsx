"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CircleCheck, RotateCcw } from "lucide-react";
import { BrandSpinner } from "@/components/dex-states";
import { SECONDARY } from "@/components/bot/form-classes";
import { useT } from "@/i18n/provider";

/** "Mark resolved" or "Reopen" on one error group. The route re-checks origin, session and the admin list. */
export function ErrorResolveButton({ id, resolved }: { id: number; resolved: boolean }) {
  const t = useT();
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [state, setState] = useState<"idle" | "busy" | "failed" | "gone">("idle");
  const busy = state === "busy" || refreshing;
  const action = resolved ? "reopen" : "resolve";

  async function run() {
    setState("busy");
    const response = await fetch("/api/discord/admin/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, id }),
      credentials: "same-origin",
    }).catch(() => null);
    if (response?.ok) {
      setState("idle");
      startRefresh(() => router.refresh());
      return;
    }
    setState(response?.status === 404 ? "gone" : "failed");
  }

  const Icon = resolved ? RotateCcw : CircleCheck;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={() => void run()} className={SECONDARY}>
        {busy ? <BrandSpinner /> : <Icon aria-hidden className="size-4" />}
        {t(resolved ? "pages.adminUI.errors.reopen" : "pages.adminUI.errors.resolve")}
      </button>
      <p role="status" className="text-sm text-chalk-300">
        {state === "failed" ? t("pages.adminUI.errors.failed") : state === "gone" ? t("pages.adminUI.errors.gone") : null}
      </p>
    </div>
  );
}
