"use client";

import { useEffect, useState } from "react";
import { Check, Flame } from "lucide-react";
import Link from "@/components/link";
import { DiscordRolesLink } from "@/components/discord-roles-link";
import { RankBadge } from "@/components/rank-badge";
import { useT } from "@/i18n/provider";
import { celestialLevel } from "@/lib/account-level";
import { trackEvent } from "@/lib/analytics";
import { DAILY_NAV_KEY, dayState, leftToday, readDayStats, type DayState } from "@/lib/member-day";
import { SYNCED_EVENT } from "@/lib/progress-signal";
import { dayUtc } from "@/lib/quiz";
import { readableRank } from "@/lib/ranks";
import { readSession, signedIn, type Session } from "@/lib/session-client";

/**
 * "Your day", at the top of the home page for a signed-in member: the name,
 * rank and level of the game account, the daily games streak and the games
 * not finished today, each one tap away. All read in the browser (the
 * session the header already asks for, the games' own memory): the page
 * itself stays the same static page for everyone, and an anonymous visitor
 * gets nothing here. A tap is filed as "Member day open" in "Return".
 */
export function MemberDay() {
  const t = useT();
  const [session, setSession] = useState<Session | null>(null);
  const [today, setToday] = useState<DayState | null>(null);

  useEffect(() => {
    let live = true;
    void readSession().then((s) => {
      if (live && signedIn(s)) setSession(s);
    });
    const update = () => setToday(dayState(readDayStats(), dayUtc(new Date())));
    const first = setTimeout(update, 0);
    // The account may bring a game played on another device.
    window.addEventListener(SYNCED_EVENT, update);
    return () => {
      live = false;
      clearTimeout(first);
      window.removeEventListener(SYNCED_EVENT, update);
    };
  }, []);

  if (!session || !today) return null;

  const name = session.pseudo ?? session.discord;
  const left = leftToday(today);
  const celestial = session.level === undefined ? null : celestialLevel(session.level);

  return (
    <section aria-labelledby="member-day" className="page-wrap pt-6">
      <div className="bevel-lg flex flex-wrap items-center gap-x-8 gap-y-4 border border-night-700/70 bg-night-900/70 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 id="member-day" className="font-heading text-xs font-bold uppercase tracking-wide text-gold-400">
            {t("memberDay.label")}
          </h2>
          <p className="mt-0.5 font-heading text-xl font-bold text-chalk-100">{name ? t("memberDay.hello", { name }) : t("memberDay.helloAnon")}</p>
          {session.level !== undefined && (
            <p className="text-sm text-chalk-400">
              {celestial === null ? t("memberDay.level", { n: session.level }) : t("memberDay.celestial", { n: celestial })}
            </p>
          )}
        </div>
        {session.rank !== undefined && <RankBadge rank={readableRank(session.rank)} size="sm" />}
        <p className="inline-flex items-center gap-1.5 text-sm text-chalk-200">
          <Flame size={16} aria-hidden className="shrink-0 text-gold-400" />
          {today.streak === 0
            ? t("memberDay.noStreak")
            : t(today.streak === 1 ? "memberDay.streak1" : "memberDay.streak", { n: today.streak })}
          {today.best > today.streak && <span className="text-chalk-500"> · {t("memberDay.best", { n: today.best })}</span>}
        </p>
        <div className="min-w-0 flex-1 basis-64">
          {left.length === 0 ? (
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-chalk-100">
              <Check size={16} aria-hidden className="text-gold-400" />
              {t("memberDay.allDone")}
            </p>
          ) : (
            <>
              <p className="text-xs text-chalk-400">{t("memberDay.left")}</p>
              <ul className="mt-1.5 flex flex-wrap gap-2">
                {left.map((game) => (
                  <li key={game}>
                    <Link
                      href={`/${game}`}
                      onClick={() => trackEvent("Return", "Member day open", game, today.streak)}
                      className="bevel-sm inline-flex min-h-10 items-center bg-gold-500 px-3 py-1.5 text-sm font-semibold text-night-950 transition-colors hover:bg-gold-400"
                    >
                      {t(`nav.${DAILY_NAV_KEY[game]}.label`)}
                      {game === "mlbbdle" && today.dle === 1 && <span className="ml-1 tabular-nums">1/2</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/account" className="font-semibold text-chalk-200 underline underline-offset-4 hover:text-gold-300">
            {t("memberDay.account")}
          </Link>
          <DiscordRolesLink placement="Home member" known className="font-semibold text-azure-300 underline underline-offset-4 hover:text-gold-300" />
        </p>
      </div>
    </section>
  );
}
