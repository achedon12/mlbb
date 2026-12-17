import { ChevronRight } from "lucide-react";
import Link from "@/components/link";
import { MatchTime } from "@/components/esports-time";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { stripOf } from "@/lib/esports-live/banner";
import { shownTournaments } from "@/lib/esports-live/read";

/**
 * A tournament being played, as one strip above the home poster: its name,
 * then the match under way, its next match (in the visitor's time) or its
 * latest result, the whole strip linking to the tournament page. Rendered
 * with the page (no space opened after load); gone outside the
 * tournament's dates. Theme colours: light on the light theme.
 */
export async function HomeEsportsStrip({ locale }: { locale: Locale }) {
  const strip = stripOf(await shownTournaments(), new Date());
  if (!strip) return null;
  const t = createT(locale);
  const { tournament, state, match } = strip;
  const decided = state === "result" && match.score && match.winner;

  return (
    <aside aria-label={t("home.esportsStrip.label")} className="border-b border-night-800 bg-night-900">
      <Link
        href={`/esports/${tournament.slug}`}
        className="group page-wrap flex h-16 items-center gap-3 sm:h-12 sm:gap-5"
      >
        <span className="flex shrink-0 items-center gap-2 font-heading text-sm font-bold uppercase tracking-wide text-gold-400 max-sm:hidden">
          <span aria-hidden className="size-2 rounded-full bg-blood-400 motion-safe:animate-pulse" />
          {t("home.esportsStrip.running", { name: tournament.shortName })}
        </span>
        <span className="min-w-0 flex-1">
          {/*
            On a phone: the tournament and the moment on a first line (the
            next match's start, "live", "latest result"), the teams alone on
            the second, at full width.
          */}
          <span className="flex min-w-0 items-center gap-2 text-xs sm:hidden">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-blood-400 motion-safe:animate-pulse" />
            <span className="shrink-0 font-heading font-bold uppercase tracking-wide text-gold-400">
              {t("home.esportsStrip.running", { name: tournament.shortName })}
            </span>
            <span aria-hidden className="text-chalk-500">·</span>
            {state === "next" && match.date ? (
              <span className="min-w-0 truncate text-chalk-300">
                <span className="sr-only">{t("home.esportsStrip.next")} </span>
                <MatchTime iso={match.date} locale={locale} />
              </span>
            ) : (
              <span className="min-w-0 truncate font-semibold text-chalk-300">{t(`home.esportsStrip.${state}`)}</span>
            )}
          </span>
          <span className="flex min-w-0 items-baseline gap-2 text-sm text-chalk-300">
            <span className="shrink-0 font-semibold text-chalk-400 max-sm:hidden">{t(`home.esportsStrip.${state}`)}</span>
            <span className="truncate font-heading text-base font-bold text-chalk-100 transition-colors group-hover:text-gold-300">
              {decided ? (
                <>
                  {match.teams[0]} <span className="score text-gold-400">{match.score![0]}–{match.score![1]}</span> {match.teams[1]}
                </>
              ) : (
                <>
                  {match.teams[0]} <span className="font-body text-xs font-semibold uppercase text-chalk-500">{t("home.esportsStrip.vs")}</span>{" "}
                  {match.teams[1]}
                </>
              )}
            </span>
            {state === "next" && match.date && (
              <MatchTime iso={match.date} locale={locale} className="shrink-0 text-chalk-400 max-sm:hidden" />
            )}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 font-heading text-sm font-bold uppercase text-chalk-200 transition-colors group-hover:text-gold-300">
          <span className="max-sm:sr-only">{t("home.esportsStrip.cta")}</span>
          <ChevronRight size={18} aria-hidden />
        </span>
      </Link>
    </aside>
  );
}
