import { isLocale, LOCALE_INTL, LOCALE_NAME, type Locale } from "@/i18n/config";
import type { T } from "@/i18n/translations";

/** Numbers, dates and names of the admin panels, in the page's language. Times are UTC, and say so. */
export function adminFormat(locale: Locale) {
  const intl = LOCALE_INTL[locale];
  const number = new Intl.NumberFormat(intl, { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(intl, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(intl, { style: "percent", maximumFractionDigits: 1 });
  const compact = new Intl.NumberFormat(intl, { notation: "compact", maximumFractionDigits: 1 });
  const unit = (n: number, name: string, digits = 0) =>
    new Intl.NumberFormat(intl, { style: "unit", unit: name, unitDisplay: "short", maximumFractionDigits: digits }).format(n);
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(intl, { timeZone: "UTC", ...options });
    return (d: Date | string | number) => format.format(new Date(d));
  };
  const language = new Intl.DisplayNames([intl], { type: "language" });
  const region = new Intl.DisplayNames([intl], { type: "region" });
  const name = (names: Intl.DisplayNames, code: string) => {
    try {
      return names.of(code) ?? code;
    } catch {
      return code;
    }
  };
  return {
    number: (n: number) => number.format(n),
    decimal: (n: number) => decimal.format(n),
    percent: (n: number) => percent.format(n),
    /** Shortened from 100,000 up, for the tiles. */
    tile: (n: number) => (n >= 100_000 ? compact.format(n) : number.format(n)),
    ms: (n: number) => `${number.format(n)} ms`,
    megabytes: (n: number) => unit(n, "megabyte"),
    bytes: (n: number) => (n >= 1024 ** 2 ? unit(n / 1024 ** 2, "megabyte", 1) : unit(n / 1024, "kilobyte", 1)),
    /** The two largest units: "3 d 4 h", "2 min 5 s". */
    duration: (seconds: number) => {
      const s = Math.max(0, Math.round(seconds));
      const parts: [number, string][] = [
        [Math.floor(s / 86_400), "day"],
        [Math.floor((s % 86_400) / 3600), "hour"],
        [Math.floor((s % 3600) / 60), "minute"],
        [s % 60, "second"],
      ];
      const first = parts.findIndex(([n]) => n > 0);
      if (first === -1) return unit(0, "second");
      return parts
        .slice(first, first + 2)
        .filter(([n]) => n > 0)
        .map(([n, u]) => unit(n, u))
        .join(" ");
    },
    day: date({ day: "numeric", month: "short" }),
    longDay: date({ weekday: "long", day: "numeric", month: "long" }),
    fullDay: date({ day: "numeric", month: "short", year: "numeric" }),
    time: date({ hour: "2-digit", minute: "2-digit" }),
    moment: date({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    /** Site languages by their own name, Discord's (en-US…) by the browser's. */
    language: (code: string) => (isLocale(code) ? LOCALE_NAME[code] : name(language, code)),
    country: (code: string) => name(region, code.toUpperCase()),
  };
}
export type AdminFormat = ReturnType<typeof adminFormat>;

/** Axis and tooltip labels of a chart's buckets. */
export function bucketLabels(keys: string[], bucket: "hour" | "day" | "week", f: AdminFormat, t: T) {
  const at = (key: string) => new Date(bucket === "hour" ? `${key}:00:00Z` : `${key}T00:00:00Z`);
  return {
    labels: keys.map((k) => (bucket === "hour" ? f.time(at(k)) : f.day(at(k)))),
    long: keys.map((k) =>
      bucket === "hour" ? `${f.moment(at(k))} UTC` : bucket === "week" ? t("pages.admin.weekOf", { date: f.day(at(k)) }) : f.longDay(at(k)),
    ),
  };
}
