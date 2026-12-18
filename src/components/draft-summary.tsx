"use client";

import { BrandSpinner, Flash } from "@/components/dex-states";
import { GameDex } from "@/components/game-dex";
import { useMemo, useState } from "react";
import { AlertTriangle, Check, Link2, RotateCcw, Settings2 } from "lucide-react";
import { HeroThumb } from "@/components/hero-picker";
import Link from "@/components/link";
import { Card, Gauge } from "@/components/ui";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import type { T } from "@/i18n/t";
import {
  analyzeTeam,
  writeSettings,
  NOTES,
  type Alert,
  type Analysis,
  type MeasuresRank,
  type TypeDamage,
} from "@/lib/composition";
import { LANES } from "@/lib/draft";
import { EstimateBar, EstimateDetails } from "@/components/draft-estimate";
import { matchupsBetween, type Side, type SimulationHero } from "@/lib/draft-simulation";
import type { MeasuredRank } from "@/lib/measured-ranks";
import { trackShare } from "@/lib/analytics";
import { counterBuildPath } from "@/lib/counter-build";
import { formatGap } from "@/lib/trends";
import { cn } from "@/lib/utils";
import { percentages, type Estimate } from "@/lib/win-estimate";
import { DRAFT_WIN } from "@/lib/share-card";
import { ShareImageButton } from "@/components/share-image-button";

/** Uses the same win estimate as the board during the draft (`lib/win-estimate`). */

/** Numbers in the page language. */
export interface NumberFormats {
  /** One decimal: rates, averages. */
  decimal: (v: number) => string;
  integer: (v: number) => string;
  /** Signed gap, one decimal. */
  signed: (v: number) => string;
}

export function useNumberFormats(): NumberFormats {
  const language = useLocale();
  return useMemo(() => {
    const locale = LOCALE_INTL[language];
    const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    return { decimal: (v) => decimal.format(v), integer: (v) => integer.format(v), signed: (v) => formatGap(v, locale) };
  }, [language]);
}

const heading3 = "font-heading text-lg font-bold text-chalk-100";
const label = "text-xs uppercase tracking-wide text-chalk-500";
const button =
  "bevel-sm inline-flex min-h-11 items-center gap-2 border border-night-700 px-3 py-2 text-sm text-chalk-300 transition-colors hover:border-gold-500/60 hover:text-gold-400";

export function DraftSummary({
  blue,
  red,
  heroes,
  measures,
  failed,
  rank,
  damageLabels,
  estimate,
  query,
  onReplay,
  onSettings,
}: {
  blue: string[];
  red: string[];
  heroes: SimulationHero[];
  measures: MeasuresRank | null;
  /** The rank's measurements could not be loaded. */
  failed: boolean;
  rank: MeasuredRank;
  damageLabels: Record<TypeDamage, string>;
  estimate: Estimate;
  /** Parameters of the draft address, without the "?". */
  query: string;
  onReplay: () => void;
  onSettings: () => void;
}) {
  const t = useT();
  const f = useNumberFormats();
  const [copied, setCopied] = useState<"ok" | "error" | null>(null);
  const bySlug = useMemo(() => new Map(heroes.map((h) => [h.slug, h])), [heroes]);
  const nameOf = (slug: string) => bySlug.get(slug)?.name ?? slug;

  const analyses = useMemo<Record<Side, Analysis>>(
    () => ({
      blue: analyzeTeam({ catalog: heroes, slugs: blue, measures }),
      red: analyzeTeam({ catalog: heroes, slugs: red, measures }),
    }),
    [heroes, blue, red, measures],
  );
  const matchups = measures ? matchupsBetween(blue, red, measures).slice(0, 8) : [];
  const rankName = t(`measuredRanks.${rank}`);
  // Shown after a draft played in the browser: the address exists.
  const address = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}?${query}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied("ok");
      trackShare("Draft", "clipboard");
    } catch {
      setCopied("error");
    }
    setTimeout(() => setCopied(null), 3000);
  }

  return (
    <section aria-labelledby="summary-title" className="space-y-8">
      {/* The draft is done: Dex jumps for it, once, and the title comes in. */}
      <div className="win-panel flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="summary-title" className="win-punch type-section text-gold-400">
            {t("pages.draftSimulatorUI.summary.title")}
          </h2>
          <div aria-hidden className="eclat mt-3 h-[3px] w-24" />
          <p className="mt-3 text-sm text-chalk-400">{t("pages.draftSimulatorUI.summary.intro", { rank: rankName })}</p>
        </div>
        <GameDex mood="won" pose="saut" beat={0} height={120} />
      </div>

      <Card>
        <h3 className={heading3}>{t("pages.draftSimulatorUI.estimate.title")}</h3>
        <div className="mt-3">
          <EstimateBar estimate={estimate} />
        </div>
        <div aria-hidden className="mt-1 flex justify-between text-xs font-semibold">
          <span className="text-azure-500">{t("pages.draftSimulatorUI.sides.blue")}</span>
          <span className="text-blood-500">{t("pages.draftSimulatorUI.sides.red")}</span>
        </div>
        {!measures && (
          <p role="status" className="mt-2 flex items-center gap-2 text-xs text-chalk-400">
            {failed ? (
              <Flash tone="error">{t("teamUI.error")}</Flash>
            ) : (
              <>
                <BrandSpinner className="text-gold-400" />
                {t("teamUI.loading")}
              </>
            )}
          </p>
        )}
        <EstimateDetails estimate={estimate} nameOf={nameOf} f={f} rank={rank} className="mt-4" />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {(["blue", "red"] as const).map((side) => (
          <TeamCard
            key={side}
            side={side}
            analysis={analyses[side]}
            measures={measures}
            rank={rank}
            bySlug={bySlug}
            damageLabels={damageLabels}
            f={f}
          />
        ))}
      </div>

      {measures && (
        <div>
          <h3 className={heading3}>{t("pages.draftSimulatorUI.summary.matchups")}</h3>
          <p className="mt-1 text-sm text-chalk-500">{t("pages.draftSimulatorUI.summary.matchupsIntro")}</p>
          {matchups.length > 0 ? (
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {matchups.map((m) => {
                const blueWins = m.points > 0;
                const a = bySlug.get(m.blue);
                const b = bySlug.get(m.red);
                return (
                  <li
                    key={`${m.blue}-${m.red}`}
                    className={cn(
                      "bevel-sm flex items-center gap-2 border bg-night-900/60 px-3 py-2 text-sm",
                      blueWins ? "border-azure-500/40" : "border-blood-500/40",
                    )}
                  >
                    {a && <HeroThumb hero={a} small />}
                    {b && <HeroThumb hero={b} small />}
                    <span className="min-w-0 flex-1 leading-snug text-chalk-100">
                      {t("pages.draftSimulatorUI.summary.matchup", {
                        winner: nameOf(blueWins ? m.blue : m.red),
                        loser: nameOf(blueWins ? m.red : m.blue),
                        pts: f.decimal(Math.abs(m.points)),
                      })}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-chalk-500">{t("pages.draftSimulatorUI.summary.noMatchup")}</p>
          )}
        </div>
      )}

      {blue.length > 0 && red.length > 0 && (
        <div>
          <h3 className={heading3}>{t("pages.draftSimulatorUI.summary.counterBuild")}</h3>
          <p className="mt-1 text-sm text-chalk-500">{t("pages.draftSimulatorUI.summary.counterBuildIntro")}</p>
          <div className="mt-3 space-y-2">
            {(
              [
                ["blue", blue, red],
                ["red", red, blue],
              ] as const
            ).map(([side, mine, theirs]) => (
              <ul key={side} aria-label={t(`pages.draftSimulatorUI.sides.${side}`)} className="flex flex-wrap gap-2">
                {mine.map((slug) => {
                  const h = bySlug.get(slug);
                  if (!h) return null;
                  return (
                    <li key={slug}>
                      <Link
                        href={counterBuildPath({ hero: slug, enemies: [...theirs] })}
                        prefetch={false}
                        className={cn(
                          "bevel-sm flex items-center gap-2 border bg-night-900/60 py-1 pl-1 pr-3 text-sm text-chalk-100 transition-colors hover:text-gold-400",
                          side === "blue" ? "border-azure-500/40" : "border-blood-500/40",
                        )}
                      >
                        <HeroThumb hero={h} small />
                        {t("pages.draftSimulatorUI.summary.counterBuildHero", { name: h.name })}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className={heading3}>{t("pages.draftSimulatorUI.summary.share")}</h3>
        <p className="mt-1 text-sm text-chalk-500">{t("pages.draftSimulatorUI.summary.shareIntro")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="min-w-0 flex-1 basis-64">
            <span className="sr-only">{t("pages.draftSimulatorUI.summary.address")}</span>
            <input
              readOnly
              value={address}
              onFocus={(e) => e.currentTarget.select()}
              className="bevel-sm min-h-11 w-full border border-night-700 bg-night-950 px-3 text-sm text-chalk-300 outline-none focus:border-gold-500"
            />
          </label>
          <button type="button" onClick={copy} className={button}>
            <Link2 size={15} aria-hidden />
            {t("teamUI.copy")}
          </button>
          <span role="status" className="text-xs">
            {copied && <Flash tone={copied}>{t(copied === "ok" ? "teamUI.linkCopied" : "teamUI.copyFailed")}</Flash>}
          </span>
        </div>
        {blue.length > 0 && red.length > 0 && (
          <ShareImageButton
            card={{
              kind: "draft",
              blue,
              red,
              win: measures ? Math.min(DRAFT_WIN.max, Math.max(DRAFT_WIN.min, percentages(estimate).blue)) : null,
              rank,
            }}
            name="Draft"
            url={address}
            className="mt-4"
          />
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={onReplay} className={button}>
            <RotateCcw size={15} aria-hidden />
            {t("pages.draftSimulatorUI.summary.newDraft")}
          </button>
          <button type="button" onClick={onSettings} className={button}>
            <Settings2 size={15} aria-hidden />
            {t("pages.draftSimulatorUI.changeSettings")}
          </button>
        </div>
      </div>
    </section>
  );
}

function alertText(a: Alert, t: T, f: NumberFormats, nameOf: (slug: string) => string): string {
  switch (a.type) {
    case "lanes":
      return t("teamUI.alerts.lanes", {
        lanes: a.lanes.map((l) => t(`lanes.${l}`)).join(", "),
        names: a.extra.map(nameOf).join(", "),
      });
    case "tank":
      return t("teamUI.alerts.tank");
    case "damage":
      return t(`teamUI.alerts.damage.${a.dominant}`);
    default:
      return t(`teamUI.alerts.${a.type}`, { v: f.decimal(a.value) });
  }
}

function TeamCard({
  side,
  analysis,
  measures,
  rank,
  bySlug,
  damageLabels,
  f,
}: {
  side: Side;
  analysis: Analysis;
  measures: MeasuresRank | null;
  rank: MeasuredRank;
  bySlug: Map<string, SimulationHero>;
  damageLabels: Record<TypeDamage, string>;
  f: NumberFormats;
}) {
  const t = useT();
  const nameOf = (slug: string) => bySlug.get(slug)?.name ?? slug;
  const { assignment, damage, notes, alerts } = analysis;
  const duos = analysis.synergies.filter((p): p is typeof p & { points: number } => p.points !== null);
  const slugs = analysis.team.map((h) => h.slug);

  return (
    <Card className={side === "blue" ? "border-azure-500/40" : "border-blood-500/40"}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className={cn("font-heading text-xl font-bold", side === "blue" ? "text-azure-500" : "text-blood-500")}>
          {t(`pages.draftSimulatorUI.sides.${side}`)}
        </h3>
        {analysis.win !== null && (
          <p className="text-sm text-chalk-300">
            {t("teamUI.averageRate")} :{" "}
            <span className="font-semibold tabular-nums text-chalk-100">{f.decimal(analysis.win)} %</span>
          </p>
        )}
      </div>

      <p className={cn("mt-4", label)}>{t("pages.draftSimulatorUI.summary.lanes")}</p>
      <ul className="mt-2 space-y-1">
        {LANES.map((lane) => {
          const slug = assignment.lanes[lane];
          const h = slug ? bySlug.get(slug) : null;
          return (
            <li key={lane} className="flex min-h-7 items-center gap-2 text-sm">
              <span className={cn("w-24 shrink-0", label)}>{t(`lanes.${lane}`)}</span>
              {h ? (
                <span className="flex min-w-0 items-center gap-2">
                  <HeroThumb hero={h} small />
                  <span className="truncate text-chalk-100">{h.name}</span>
                </span>
              ) : (
                <span className="italic text-blood-500">{t("teamUI.toFill")}</span>
              )}
            </li>
          );
        })}
      </ul>
      {assignment.extra.length > 0 && (
        <p className="mt-2 text-xs text-blood-500">{t("teamUI.noLane", { names: assignment.extra.map(nameOf).join(", ") })}</p>
      )}

      {damage.physicalShare !== null && (
        <>
          <p className={cn("mt-5", label)}>{t("teamUI.damage")}</p>
          <div
            role="img"
            aria-label={t("teamUI.damageShare", {
              physical: f.integer(damage.physicalShare * 100),
              magic: f.integer((1 - damage.physicalShare) * 100),
            })}
            className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-night-800"
          >
            <span className="h-full bg-gold-500" style={{ width: `${damage.physicalShare * 100}%` }} />
            <span className="h-full bg-azure-500" style={{ width: `${(1 - damage.physicalShare) * 100}%` }} />
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-chalk-300">
            {(["physical", "magic", "mixed"] as const).map(
              (d) =>
                damage[d] > 0 && (
                  <li key={d} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 rounded-full",
                        d === "physical" ? "bg-gold-500" : d === "magic" ? "bg-azure-500" : "bg-chalk-500",
                      )}
                    />
                    {damageLabels[d]}
                    <span className="font-semibold tabular-nums text-chalk-100">{f.integer(damage[d])}</span>
                  </li>
                ),
            )}
          </ul>
        </>
      )}

      <p className={cn("mt-5", label)}>{t("teamUI.ratings")}</p>
      <dl className="mt-2 space-y-2">
        {NOTES.map((n) => {
          const value = notes[n];
          if (value === null) return null;
          return (
            <div key={n} className="grid grid-cols-[minmax(0,8rem)_1fr] items-center gap-3 text-sm">
              <dt className="text-chalk-300">{t(`compareUI.${n}`)}</dt>
              <dd>
                <Gauge value={value} text={f.decimal(value)} />
              </dd>
            </div>
          );
        })}
      </dl>

      <p className={cn("mt-5", label)}>{t("teamUI.alerts.title")}</p>
      {alerts.length > 0 ? (
        <ul className="mt-2 space-y-1.5">
          {alerts.map((a) => (
            <li key={a.type} className="flex gap-2 text-sm leading-snug text-chalk-100">
              <AlertTriangle size={15} aria-hidden className="mt-0.5 shrink-0 text-blood-500" />
              {alertText(a, t, f, nameOf)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 flex gap-2 text-sm text-chalk-300">
          <Check size={15} aria-hidden className="mt-0.5 shrink-0 text-emerald-400" />
          {t("teamUI.alerts.none")}
        </p>
      )}

      <p className={cn("mt-5", label)}>{t("pages.draftSimulatorUI.summary.duos")}</p>
      {measures && duos.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {duos.map((p) => (
            <li key={`${p.a}-${p.b}`} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate text-chalk-100">
                {nameOf(p.a)} + {nameOf(p.b)}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-emerald-400">
                {f.signed(p.points)} {t("counters.pts")}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-chalk-500">{t("pages.draftSimulatorUI.summary.noDuo")}</p>
      )}

      <Link
        href={`/tools/team?${writeSettings("", slugs, rank)}`}
        className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-gold-400 transition-colors hover:text-gold-500"
      >
        {t("pages.draftSimulatorUI.summary.fullAnalysis")} →
      </Link>
    </Card>
  );
}
