import Link from "@/components/link";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";

/** For a first visit: new players are sent to the five-step path rather than the meta pages. */
export function HomeBeginner({ locale }: { locale: Locale }) {
  const t = createT(locale);
  return (
    <section aria-labelledby="home-beginner" className="border-y border-night-800 bg-night-950">
      <div className="page-wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6">
        <div className="min-w-0">
          <h2 id="home-beginner" className="font-heading text-lg font-bold uppercase text-chalk-100">
            {t("home.beginner.title")}
          </h2>
          <p className="mt-1 text-sm text-chalk-400">{t("home.beginner.lead")}</p>
        </div>
        <Link href="/guides/beginner" className="btn btn-primary">
          {t("home.beginner.cta")}
        </Link>
      </div>
    </section>
  );
}
