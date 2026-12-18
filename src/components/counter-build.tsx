"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link2, Plus, RotateCcw, X } from "lucide-react";
import { Flash } from "@/components/dex-states";
import { HeroSelector, HeroThumb, type HeroPickable } from "@/components/hero-picker";
import { LightImage } from "@/components/light-image";
import Link from "@/components/link";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import { trackShare } from "@/lib/analytics";
import {
  counterAdvice,
  damageMix,
  ENEMIES_MAX,
  readCounterBuild,
  writeCounterBuild,
  type Advice,
  type CounterTraits,
} from "@/lib/counter-build";
import { cn } from "@/lib/utils";

export interface CounterLabel {
  name: string;
  image: string | null;
  href?: string;
}

export interface CounterBuildData {
  heroes: HeroPickable[];
  traits: Record<string, CounterTraits>;
  /** Items still in the game. */
  available: string[];
  labels: Record<Advice["kind"], Record<string, CounterLabel>>;
}

const button =
  "bevel-sm inline-flex items-center gap-2 border border-night-700 px-3 py-1.5 text-sm text-chalk-300 transition-colors hover:border-gold-500/60 hover:text-gold-400";

type Open = "hero" | "enemy" | null;

/** Hero and lineup live in the URL, read after mount so the page stays static. */
export function CounterBuild({ data }: { data: CounterBuildData }) {
  const t = useT();
  const locale = useLocale();
  const [hero, setHero] = useState<string | null>(null);
  const [enemies, setEnemies] = useState<string[]>([]);
  const [open, setOpen] = useState<Open>(null);
  const [copy, setCopy] = useState<"ok" | "error" | null>(null);

  const bySlug = useMemo(() => new Map(data.heroes.map((h) => [h.slug, h])), [data.heroes]);
  const available = useMemo(() => new Set(data.available), [data.available]);
  const nameOf = (slug: string) => bySlug.get(slug)?.name ?? slug;
  const list = new Intl.ListFormat(LOCALE_INTL[locale], { style: "short", type: "conjunction" });

  const read = useRef(false);
  useEffect(() => {
    if (!read.current) {
      read.current = true;
      const settings = readCounterBuild(window.location.search, new Set(bySlug.keys()));
      if (settings.hero || settings.enemies.length) {
        /* eslint-disable react-hooks/set-state-in-effect -- reading the URL after mount */
        setHero(settings.hero);
        setEnemies(settings.enemies);
        /* eslint-enable react-hooks/set-state-in-effect */
        return;
      }
    }
    const suffix = writeCounterBuild(window.location.search, { hero, enemies });
    window.history.replaceState(null, "", suffix ? `?${suffix}` : window.location.pathname);
  }, [hero, enemies, bySlug]);

  const me = hero ? data.traits[hero] : undefined;
  const foes = enemies.flatMap((s) => data.traits[s] ?? []);
  const advice = me ? counterAdvice(me, foes, available) : [];
  const mix = damageMix(foes);
  const count = (key: keyof CounterTraits) => foes.filter((f) => f[key] === true).length;

  function choose(slug: string) {
    if (open === "hero") {
      setHero(slug);
      setEnemies((l) => l.filter((s) => s !== slug));
    } else if (open === "enemy") {
      setEnemies((l) => (l.includes(slug) || l.length >= ENEMIES_MAX ? l : [...l, slug]));
    }
    setOpen(null);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopy("ok");
      trackShare("Counter build", "clipboard");
    } catch {
      setCopy("error");
    }
    setTimeout(() => setCopy(null), 3000);
  }

  const chip = (slug: string, tone: "azure" | "blood", onRemove: () => void) => {
    const h = bySlug.get(slug);
    if (!h) return null;
    return (
      <li
        key={slug}
        className={cn(
          "bevel-sm flex items-center gap-2 border bg-night-900/60 py-1 pl-1 pr-1",
          tone === "azure" ? "border-azure-500/40" : "border-blood-500/40",
        )}
      >
        <HeroThumb hero={h} small />
        <span className="max-w-28 truncate text-sm text-chalk-100">{h.name}</span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("draftUI.remove", { name: h.name })}
          className="grid size-8 place-items-center text-chalk-500 transition-colors hover:text-blood-500"
        >
          <X size={14} aria-hidden />
        </button>
      </li>
    );
  };

  const addButton = (target: Exclude<Open, null>, label: string) => (
    <li>
      <button
        type="button"
        onClick={() => setOpen(target)}
        className="bevel-sm inline-flex min-h-10 items-center gap-2 border border-dashed border-night-600 px-3 py-1.5 text-sm text-chalk-300 transition-colors hover:border-gold-500/60 hover:text-gold-400"
      >
        <Plus size={16} aria-hidden />
        {label}
      </button>
    </li>
  );

  const reasonLine = (rule: string, heroes: string[]) =>
    t(`pages.counterBuildUI.reason.${rule}`, { n: heroes.length, names: list.format(heroes.map(nameOf)) });

  return (
    <div className="space-y-10">
      <div className="grid gap-6 sm:grid-cols-2">
        <section aria-labelledby="counter-hero">
          <h2 id="counter-hero" className="font-heading text-xl font-bold text-chalk-100">
            {t("pages.counterBuildUI.hero")}
          </h2>
          <p className="mt-1 text-sm text-chalk-500">{t("pages.counterBuildUI.heroDesc")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {hero ? chip(hero, "azure", () => setHero(null)) : addButton("hero", t("pages.counterBuildUI.chooseHero"))}
          </ul>
        </section>
        <section aria-labelledby="counter-enemies">
          <h2 id="counter-enemies" className="font-heading text-xl font-bold text-chalk-100">
            {t("pages.counterBuildUI.enemies")}
          </h2>
          <p className="mt-1 text-sm text-chalk-500">
            {t("pages.counterBuildUI.enemiesDesc", { n: enemies.length, max: ENEMIES_MAX })}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {enemies.map((slug) => chip(slug, "blood", () => setEnemies((l) => l.filter((s) => s !== slug))))}
            {enemies.length < ENEMIES_MAX && addButton("enemy", t("pages.counterBuildUI.addEnemy"))}
          </ul>
        </section>
      </div>

      {(hero || enemies.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copyLink} className={button}>
            <Link2 size={14} aria-hidden />
            {t("pages.counterBuildUI.copy")}
          </button>
          <button
            type="button"
            onClick={() => {
              setHero(null);
              setEnemies([]);
            }}
            className={button}
          >
            <RotateCcw size={14} aria-hidden />
            {t("draftUI.clearAll")}
          </button>
          <span role="status" className="text-xs">
            {copy && <Flash tone={copy}>{t(copy === "ok" ? "pages.counterBuildUI.linkCopied" : "pages.counterBuildUI.copyFailed")}</Flash>}
          </span>
        </div>
      )}

      {foes.length > 0 && (
        <section aria-labelledby="counter-lineup">
          <h2 id="counter-lineup" className="font-heading text-xl font-bold text-chalk-100">
            {t("pages.counterBuildUI.lineup")}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {(
              [
                ["physical", mix.physical],
                ["magic", mix.magic],
                ["heals", count("heals")],
                ["control", count("control")],
                ["durable", count("durable")],
                ["burst", count("burst")],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="bevel-sm border border-night-700/70 bg-night-900/60 px-3 py-2">
                <dt className="text-[0.7rem] uppercase tracking-wide text-chalk-500">{t(`pages.counterBuildUI.traits.${key}`)}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-chalk-100">
                  {new Intl.NumberFormat(LOCALE_INTL[locale], { maximumFractionDigits: 1 }).format(value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="counter-advice" aria-live="polite">
        <h2 id="counter-advice" className="font-heading text-2xl font-bold text-chalk-100">
          {t("pages.counterBuildUI.adviceTitle")}
        </h2>
        <div aria-hidden className="gold-rule mt-2 h-0.5 w-16" />
        {!hero || foes.length === 0 ? (
          <p className="mt-4 max-w-2xl leading-relaxed text-chalk-500">{t("pages.counterBuildUI.intro")}</p>
        ) : advice.length === 0 ? (
          <p className="mt-4 max-w-2xl leading-relaxed text-chalk-300">
            {t("pages.counterBuildUI.none", { name: nameOf(hero) })}
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {advice.map((a) => {
              const label = data.labels[a.kind][a.key] ?? { name: a.key, image: null };
              return (
                <li key={`${a.kind}-${a.key}`} className="bevel-sm flex gap-3 border border-night-700/70 bg-night-900/60 p-3">
                  {label.image ? (
                    <LightImage src={label.image} alt="" width={48} height={48} className="size-12 shrink-0 object-contain" />
                  ) : (
                    <span aria-hidden className="size-12 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[0.7rem] uppercase tracking-wide text-chalk-500">{t(`pages.counterBuildUI.kind.${a.kind}`)}</p>
                    <h3 className="font-semibold text-chalk-100">
                      {label.href ? (
                        <Link href={label.href} prefetch={false} className="transition-colors hover:text-gold-400">
                          {label.name}
                        </Link>
                      ) : (
                        label.name
                      )}
                    </h3>
                    <ul className="mt-1 space-y-0.5 text-sm text-chalk-300">
                      {a.reasons.map((r) => (
                        <li key={r.rule}>
                          {reasonLine(r.rule, r.heroes)} → <span className="text-gold-400">{label.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {hero && (
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href={`/heroes/${hero}`} className="font-semibold text-gold-400 transition-colors hover:text-gold-500">
              {t("pages.counterBuildUI.heroBuilds", { name: nameOf(hero) })} →
            </Link>
            <Link href="/tools/build" className="font-semibold text-gold-400 transition-colors hover:text-gold-500">
              {t("pages.counterBuildUI.simulator")} →
            </Link>
          </p>
        )}
      </section>

      {open && (
        <HeroSelector
          heroes={data.heroes}
          excluded={new Set(open === "hero" ? [] : [...enemies, ...(hero ? [hero] : [])])}
          lane={null}
          title={t(open === "hero" ? "pages.counterBuildUI.chooseHero" : "pages.counterBuildUI.addEnemy")}
          onChoose={choose}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
