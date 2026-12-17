import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { longDate, dateMeasure, patchCurrent } from "@/lib/freshness";
import { cn } from "@/lib/utils";

/** Shown at the top of data pages; echoed by the structured data's `dateModified`. */
/**
 * Chips wrap on a phone instead of adding a line of prose. `date` overrides the
 * snapshot date for pages not based on it.
 */
export function freshnessFacts(locale: Locale, before?: string, date: string = dateMeasure): React.ReactNode[] {
  const t = createT(locale);
  return [
    before,
    <time key="date" dateTime={date}>
      {t("pages.freshness.updatedOn", { date: longDate(locale, date) })}
    </time>,
    patchCurrent ? t("pages.freshness.patch", { v: patchCurrent.version }) : null,
  ];
}

export function FreshnessLine({
  locale,
  before,
  className,
}: {
  locale: Locale;
  /** Text placed before the date (« 132 ranked heroes »). */
  before?: string;
  className?: string;
}) {
  const t = createT(locale);
  return (
    <p className={cn("text-sm text-chalk-500", className)}>
      {before && <>{before} · </>}
      <time dateTime={dateMeasure}>{t("pages.freshness.updatedOn", { date: longDate(locale) })}</time>
      {patchCurrent && <> · {t("pages.freshness.patch", { v: patchCurrent.version })}</>}
    </p>
  );
}
