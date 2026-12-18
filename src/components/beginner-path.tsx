"use client";

import { useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import {
  BEGINNER_STEPS,
  nextStep,
  progressServerSnapshot,
  progressSnapshot,
  saveProgress,
  subscribeToProgress,
  toggleStep,
  type BeginnerStep,
} from "@/lib/beginner-progress";
import { cn } from "@/lib/utils";

/** The steps are rendered on the server; only the ticks and the "next step" flow live here. */

export interface PathStep {
  id: BeginnerStep;
  title: string;
}

const anchor = (id: BeginnerStep) => `step-${id}`;

function useProgress() {
  return useSyncExternalStore(subscribeToProgress, progressSnapshot, progressServerSnapshot);
}

export function BeginnerProgress({ steps }: { steps: PathStep[] }) {
  const t = useT();
  const done = useProgress();
  const next = nextStep(done);
  const title = (id: BeginnerStep) => steps.find((s) => s.id === id)?.title ?? id;
  return (
    <div className="bevel border border-night-800 bg-night-900/60 p-4 sm:p-5">
      <p className="text-sm font-semibold text-chalk-100" aria-live="polite">
        {t("pages.beginnerUI.progress", { n: done.length, total: BEGINNER_STEPS.length })}
      </p>
      <div aria-hidden className="mt-2 h-2 overflow-hidden bg-night-800">
        <div className="h-full bg-gold-400 transition-[width] duration-300" style={{ width: `${(done.length / BEGINNER_STEPS.length) * 100}%` }} />
      </div>
      <ol className="mt-4 grid gap-1 text-sm sm:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${anchor(s.id)}`}
              className={cn("flex min-h-11 items-center gap-2 text-chalk-300 hover:text-gold-300", s.id === next && "font-semibold text-gold-400")}
            >
              <span
                aria-hidden
                className={cn("grid size-6 shrink-0 place-items-center border text-xs", done.includes(s.id) ? "border-gold-400 bg-gold-400 text-night-950" : "border-night-600")}
              >
                {done.includes(s.id) ? <Check size={14} /> : i + 1}
              </span>
              {s.title}
              {done.includes(s.id) && <span className="sr-only">{t("pages.beginnerUI.doneMark")}</span>}
            </a>
          </li>
        ))}
      </ol>
      {next ? (
        <a href={`#${anchor(next)}`} className="btn btn-primary mt-4">
          {done.length ? t("pages.beginnerUI.continue", { step: title(next) }) : t("pages.beginnerUI.start")}
        </a>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm text-chalk-200">{t("pages.beginnerUI.complete")}</p>
          <button type="button" onClick={() => saveProgress([])} className="min-h-11 text-sm text-chalk-400 underline underline-offset-4 hover:text-chalk-100">
            {t("pages.beginnerUI.reset")}
          </button>
        </div>
      )}
    </div>
  );
}

export function StepDone({ step, nextTitle }: { step: BeginnerStep; nextTitle: string | null }) {
  const t = useT();
  const done = useProgress();
  const checked = done.includes(step);
  const index = BEGINNER_STEPS.indexOf(step);
  const following = BEGINNER_STEPS[index + 1];

  function set(on: boolean) {
    const list = toggleStep(done, step, on);
    saveProgress(list);
    if (on) trackEvent("Beginner path", list.length === BEGINNER_STEPS.length ? "Complete" : "Step", step);
  }

  function goNext() {
    if (!checked) set(true);
    const target = following ? document.getElementById(anchor(following)) : document.getElementById("beginner-top");
    target?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    target?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-night-800 pt-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-chalk-200">
        <input type="checkbox" checked={checked} onChange={(e) => set(e.target.checked)} className="size-5 accent-gold-500" />
        {t("pages.beginnerUI.markDone")}
      </label>
      <button type="button" onClick={goNext} className="btn btn-primary">
        {nextTitle ? t("pages.beginnerUI.next", { step: nextTitle }) : t("pages.beginnerUI.finishPath")}
      </button>
    </div>
  );
}
