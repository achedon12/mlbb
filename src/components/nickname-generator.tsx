"use client";

import { DexNotice, Flash } from "@/components/dex-states";
import { Check, ChevronDown, CircleCheck, Copy, Plus, Share2, Shuffle, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "@/components/link";
import { Card } from "@/components/ui";
import { LOCALE_INTL } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/provider";
import {
  DECORATIONS,
  GUIDE_LENGTH,
  INPUT_MAX,
  POPULAR_SHOWN,
  POPULAR_STYLES,
  PRESETS,
  SYMBOLS,
  decorate,
  fit,
  insertAt,
  measure,
  parseShared,
  pickRandom,
  sanitize,
  sharedQuery,
  stylize,
  type Decoration,
  type Fit,
  type Preset,
  type Style,
} from "@/lib/nicknames";
import {
  clearHistory,
  historyServerSnapshot,
  historySnapshot,
  rememberNickname,
  subscribeToHistory,
} from "@/lib/nickname-history";
import { trackEvent, trackShare } from "@/lib/analytics";
import { useDiscordMoment } from "@/components/discord-moment";
import { DiscordJoinLink } from "@/components/discord-join-link";
import { SupportCard } from "@/components/support-links";
import { communityInvite } from "@/lib/bot/public";
import { cn } from "@/lib/utils";

/**
 * Stylish nickname generator, built for the phone it is mostly used on: the
 * name field, then every style in the order visitors copy them, a whole row
 * copying in one tap. Each row says whether the result fits the length a
 * guide gives, and a nickname longer than that asks once before it is copied.
 * The chosen style is previewed as the game shows it, ready-made looks pair
 * a style with a decoration, symbols slip into the name, and the last copied
 * nicknames stay in the browser for the next visit. Everything runs in the
 * browser; nothing is sent.
 */

/** How long the copy confirmation stays on screen. */
const TOAST_MS = 2500;
/** Longer when the confirmation carries the Discord link: long enough to click it. */
const TOAST_LINK_MS = 4500;

/**
 * Copies to the clipboard. The modern API fails outside a secure context or
 * without permission (some in-app browsers): fall back to a hidden text area,
 * then admit failure.
 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

const primaryButton =
  "bevel-sm inline-flex min-h-12 shrink-0 items-center justify-center gap-2 bg-gold-500 px-5 font-semibold text-night-950 transition-colors hover:bg-gold-400";
const secondaryButton =
  "bevel-sm inline-flex min-h-12 shrink-0 items-center justify-center gap-2 border border-gold-500/60 px-5 font-semibold text-gold-400 transition-colors hover:border-gold-400 hover:text-gold-300";
const quietButton =
  "inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-semibold text-chalk-400 transition-colors hover:text-gold-400";
/** A big tappable tile: its own background layer, since the bevel clips its children. */
const tile = (active: boolean) =>
  cn(
    "bevel-sm border transition-[background-color,border-color,transform] active:translate-y-px",
    active ? "border-gold-400 bg-gold-500/15" : "border-night-700/70 bg-night-900/60 hover:border-night-600",
  );
const sectionTitle = "font-heading text-xl font-bold text-chalk-100";

const FIT_TONE: Record<Fit, string> = {
  ok: "text-azure-400",
  unsure: "text-gold-400",
  long: "text-blood-500",
  short: "text-blood-500",
};

type Toast = { text: string; failed: boolean; invite?: string | null };
/** Where a copy was asked from: the row of the style, or the preview's button. */
type Origin = "row" | "preview";
type Pending = { style: Style; from: Origin };

export function NicknameGenerator() {
  const t = useT();
  const locale = useLocale();
  const number = new Intl.NumberFormat(LOCALE_INTL[locale]);
  const inputId = useId();
  const helpId = useId();
  const symbolsId = useId();
  const [input, setInput] = useState(() => t("pages.nicknameUI.example"));
  const [style, setStyle] = useState<Style>("bold");
  const [decoration, setDecoration] = useState<Decoration>(DECORATIONS[0]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [copied, setCopied] = useState<Style | null>(null);
  // The last copy, which keeps its explanation and the next steps open under it.
  const [last, setLast] = useState<Pending | null>(null);
  // A nickname over the guide's length, waiting for "copy anyway".
  const [confirming, setConfirming] = useState<Pending | null>(null);
  const [allStyles, setAllStyles] = useState(false);
  const [symbolsOpen, setSymbolsOpen] = useState(false);
  const recent = useSyncExternalStore(subscribeToHistory, historySnapshot, historyServerSnapshot);
  // The Discord invitation after a copy, once the confirmation is gone.
  const discord = useDiscordMoment();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const preview = useRef<HTMLDivElement>(null);
  /** Where a symbol goes: the caret of the field, the end until the field is used. */
  const caret = useRef<number | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A shared link (?n=…&s=…&d=…) reopens the generator on its nickname.
  useEffect(() => {
    const shared = parseShared(window.location.search);
    if (!shared) return;
    /* eslint-disable react-hooks/set-state-in-effect -- the address is only known in the browser */
    setInput(shared.name);
    if (shared.style) setStyle(shared.style);
    if (shared.decoration) setDecoration(shared.decoration);
    /* eslint-enable react-hooks/set-state-in-effect */
    trackEvent("Nickname", "Shared link", shared.style ?? undefined);
  }, []);

  const name = sanitize(input);
  const render = (s: Style, d: Decoration = decoration) => decorate(stylize(name, s), d);
  const selected = render(style);
  const length = measure(selected);
  // The most copied styles first; the one in use stays listed even when it is further down.
  const listed = allStyles
    ? POPULAR_STYLES
    : [...POPULAR_STYLES.slice(0, POPULAR_SHOWN), ...(POPULAR_STYLES.indexOf(style) >= POPULAR_SHOWN ? [style] : [])];
  const hidden = POPULAR_STYLES.length - POPULAR_SHOWN;

  /** The sentence that places a nickname against the guide's length. */
  const fitText = (text: string) => {
    const m = measure(text);
    return t(`pages.nicknameUI.fitText.${fit(text)}`, {
      n: number.format(m.codePoints),
      u: number.format(m.utf16Units),
      min: GUIDE_LENGTH.min,
      max: GUIDE_LENGTH.max,
    });
  };

  function flash(next: Toast, duration: number, onEnd?: () => void) {
    setToast(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setToast(null);
      onEnd?.();
    }, duration);
  }

  /** Copies a text and says so; the recent list and the stats are told by the callers. */
  async function copyAndTell(text: string): Promise<boolean> {
    const ok = await copyText(text);
    // Every successful copy says where to show the nickname off: a link in the
    // confirmation itself, not one more card. The card comes once a session.
    const invite = ok ? communityInvite() : null;
    const duration = invite ? TOAST_LINK_MS : TOAST_MS;
    if (ok) discord.offer("nickname", duration + 200);
    flash(
      ok
        ? { text: t("pages.nicknameUI.copied", { nickname: text }), failed: false, invite }
        : { text: t("pages.nicknameUI.copyFailed"), failed: true },
      duration,
      () => setCopied(null),
    );
    return ok;
  }

  async function copy(s: Style, from: Origin) {
    const text = render(s);
    if (!text) return;
    setStyle(s);
    setConfirming(null);
    const ok = await copyAndTell(text);
    setCopied(ok ? s : null);
    if (!ok) return;
    trackEvent("Nickname", "Copy", s);
    rememberNickname(text, s);
    setLast({ style: s, from });
  }

  /**
   * A copy asked for: straight away, unless the nickname is over the guide's
   * length — then once more, after the warning, with "copy anyway".
   */
  function ask(s: Style, from: Origin) {
    const text = render(s);
    if (!text) return;
    const waiting = confirming?.style === s && confirming.from === from;
    if (fit(text) === "long" && !waiting) {
      setStyle(s);
      setConfirming({ style: s, from });
      trackEvent("Nickname", "Length warning", s);
      return;
    }
    if (waiting) trackEvent("Nickname", "Copy anyway", s);
    void copy(s, from);
  }

  async function copyRecent(text: string, s: Style) {
    const ok = await copyAndTell(text);
    if (!ok) return;
    trackEvent("Nickname", "Copy recent", s);
    rememberNickname(text, s);
  }

  function forgetRecent() {
    clearHistory();
    trackEvent("Nickname", "Clear recent");
  }

  /** The share sheet where there is one; otherwise the link goes to the clipboard. */
  async function share() {
    if (!name) return;
    const url = `${window.location.origin}${window.location.pathname}${sharedQuery(name, style, decoration)}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: t("pages.nicknameUI.shareTitle"),
          text: t("pages.nicknameUI.shareText", { nickname: selected }),
          url,
        });
        trackShare("Nickname", "native");
        return;
      } catch (e) {
        // Closing the share sheet is not a failure; any other refusal falls back to the clipboard.
        if ((e as Error).name === "AbortError") return;
      }
    }
    const ok = await copyText(url);
    if (ok) trackShare("Nickname", "clipboard");
    flash({ text: t(ok ? "pages.nicknameUI.linkCopied" : "pages.nicknameUI.shareFailed"), failed: !ok }, TOAST_MS);
  }

  /** Brings the preview back on screen when the choice was made below it. */
  function showPreview() {
    const el = preview.current;
    if (!el || el.getBoundingClientRect().top >= 64) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }

  function choosePreset(p: Preset) {
    setStyle(p.style);
    setDecoration(p.decoration);
    setConfirming(null);
    trackEvent("Nickname", "Preset", p.key);
    showPreview();
  }

  function random() {
    const pick = pickRandom();
    setStyle(pick.style);
    setDecoration(pick.decoration);
    setConfirming(null);
  }

  function addSymbol(symbol: string) {
    const next = insertAt(input, symbol, caret.current ?? input.length);
    setInput(next.value);
    caret.current = next.caret;
    trackEvent("Nickname", "Add symbol", symbol);
  }

  function toggleStyles() {
    if (!allStyles) trackEvent("Nickname", "More styles");
    setAllStyles(!allStyles);
  }

  /** What else the site has, right where the nickname was copied: most visitors leave here. */
  const nextSteps = (
    <nav aria-label={t("pages.nicknameUI.nextLabel")} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="text-chalk-300">{t("pages.nicknameUI.nextLabel")}</span>
      <Link
        href="/games"
        onClick={() => trackEvent("Nickname", "Next step", "games")}
        className="inline-flex min-h-11 items-center font-semibold text-gold-400 hover:text-gold-500"
      >
        {t("pages.nicknameUI.nextGames")} →
      </Link>
      <Link
        href="/tier-list"
        onClick={() => trackEvent("Nickname", "Next step", "tier-list")}
        className="inline-flex min-h-11 items-center font-semibold text-gold-400 hover:text-gold-500"
      >
        {t("pages.nicknameUI.nextTierList")} →
      </Link>
    </nav>
  );

  /** The warning shown instead of copying a nickname over the guide's length. */
  const lengthWarning = (s: Style, from: Origin) => (
    <div role="alert" className="border-l-2 border-blood-500 pl-3 text-sm leading-relaxed">
      <p className="text-chalk-200">
        {t("pages.nicknameUI.overGuide", { max: GUIDE_LENGTH.max })} {t("pages.nicknameUI.longTip")}
      </p>
      <button type="button" onClick={() => ask(s, from)} className={cn(secondaryButton, "mt-2 min-h-11 px-4 text-sm")}>
        <Copy size={16} aria-hidden />
        {t("pages.nicknameUI.copyAnyway")}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <Card>
        <label htmlFor={inputId} className="text-xs uppercase tracking-wide text-chalk-500">
          {t("pages.nicknameUI.input")}
        </label>
        <div className="mt-1.5 flex gap-2 sm:gap-3">
          <input
            id={inputId}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              caret.current = e.target.selectionStart;
            }}
            onSelect={(e) => {
              caret.current = e.currentTarget.selectionStart;
            }}
            maxLength={INPUT_MAX * 2}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-describedby={helpId}
            className="bevel-sm min-h-12 min-w-0 flex-1 border border-night-700 bg-night-900 px-3 py-2.5 text-lg text-chalk-100 outline-none transition-colors focus:border-gold-500"
          />
          {/* On a phone, the icon alone: the field keeps the width. */}
          <button type="button" onClick={random} className={cn(primaryButton, "w-12 px-0 sm:w-auto sm:px-5")}>
            <Shuffle size={18} aria-hidden />
            <span className="max-sm:sr-only">{t("pages.nicknameUI.random")}</span>
          </button>
        </div>
        <p id={helpId} className="mt-2 text-xs leading-relaxed text-chalk-500">
          {t("pages.nicknameUI.help")}
        </p>

        {/* min-w-0: a fieldset is as wide as its content by default, and the scrolling row would widen the page. */}
        <fieldset className="mt-4 min-w-0">
          <legend className="text-xs uppercase tracking-wide text-chalk-500">{t("pages.nicknameUI.decorations")}</legend>
          {/* One scrolling row on a phone (the last tile cut at the edge shows there is more); a grid above.
              Positioned, so the tiles' screen-reader labels (absolute) stay inside the scroller instead of widening the page. */}
          <div className="relative -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0 sm:pb-0">
            {DECORATIONS.map((d) => {
              const active = d.key === decoration.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDecoration(d)}
                  className={cn(
                    tile(active),
                    "inline-flex min-h-12 min-w-16 shrink-0 items-center justify-center px-2 text-base sm:min-w-0 sm:px-1",
                    active ? "text-gold-300" : "text-chalk-200",
                  )}
                >
                  {d.key === "none" ? (
                    <span className="text-sm">{t("pages.nicknameUI.none")}</span>
                  ) : (
                    <>
                      <span aria-hidden className="whitespace-nowrap">
                        {d.before}
                        <span className="px-0.5 opacity-50">·</span>
                        {d.after}
                      </span>
                      <span className="sr-only">{t(`pages.nicknameUI.decoration.${d.key}`)}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-3">
          <button
            type="button"
            aria-expanded={symbolsOpen}
            aria-controls={symbolsId}
            onClick={() => setSymbolsOpen(!symbolsOpen)}
            className={cn(quietButton, "-ml-2")}
          >
            <Plus size={16} aria-hidden />
            {t("pages.nicknameUI.symbols")}
            <span aria-hidden className="font-normal text-chalk-500">
              {SYMBOLS.slice(0, 4).join(" ")}
            </span>
            <ChevronDown size={16} aria-hidden className={cn("transition-transform", symbolsOpen && "rotate-180")} />
          </button>
          <div id={symbolsId} hidden={!symbolsOpen}>
            <p className="mt-1 text-xs leading-relaxed text-chalk-500">{t("pages.nicknameUI.symbolsLead")}</p>
            <div className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-12">
              {SYMBOLS.map((symbol) => (
                <button
                  key={symbol}
                  type="button"
                  onClick={() => addSymbol(symbol)}
                  aria-label={t("pages.nicknameUI.addSymbol", { symbol })}
                  className={cn(tile(false), "inline-flex min-h-11 items-center justify-center text-lg text-chalk-100")}
                >
                  <span aria-hidden>{symbol}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {recent.length > 0 && (
        <section aria-labelledby="recent-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recent-title" className={sectionTitle}>
              {t("pages.nicknameUI.recentTitle")}
            </h2>
            <button type="button" onClick={forgetRecent} className={cn(quietButton, "-mr-2")}>
              {t("pages.nicknameUI.recentClear")}
            </button>
          </div>
          <p className="text-xs text-chalk-500">{t("pages.nicknameUI.recentLead")}</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {recent.map((r) => (
              <li key={r.text}>
                <button
                  type="button"
                  onClick={() => copyRecent(r.text, r.style)}
                  aria-label={t("pages.nicknameUI.copyRecent", { nickname: r.text })}
                  className={cn(tile(false), "flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left")}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block break-all font-sans text-lg leading-snug text-chalk-100">{r.text}</span>
                    <span className="block text-xs text-chalk-500">{t(`pages.nicknameUI.style.${r.style}`)}</span>
                  </span>
                  <Copy size={18} aria-hidden className="shrink-0 text-chalk-400" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {name === "" ? (
        <DexNotice pose="pointe">{t("pages.nicknameUI.empty")}</DexNotice>
      ) : (
        <>
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6">
            <section aria-labelledby="styles-title">
              <h2 id="styles-title" className={sectionTitle}>
                {t("pages.nicknameUI.stylesTitle")}
              </h2>
              <p className="mt-1 text-sm text-chalk-500">{t("pages.nicknameUI.stylesLead")}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                {listed.map((s) => {
                  const text = render(s);
                  const styleName = t(`pages.nicknameUI.style.${s}`);
                  const state = fit(text);
                  const fitId = `fit-${s}`;
                  const active = s === style;
                  const warning = confirming?.style === s && confirming.from === "row";
                  const open = !warning && last?.style === s && last.from === "row";
                  return (
                    <li key={s} className={cn("relative", (warning || open) && "sm:col-span-2 lg:col-span-1")}>
                      {/* The bevel clips its children: it stays on a background layer. */}
                      <div aria-hidden className={cn(tile(active), "absolute inset-0")} />
                      <button
                        type="button"
                        onClick={() => ask(s, "row")}
                        aria-label={t("pages.nicknameUI.copyStyle", { style: styleName })}
                        aria-describedby={fitId}
                        className="relative flex min-h-16 w-full items-center gap-3 py-2 pl-3.5 pr-2 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block break-all font-sans text-xl leading-snug text-chalk-100">{text}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="text-chalk-500">{styleName}</span>
                            <FitBadge id={fitId} fit={state} />
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "bevel-sm grid size-11 shrink-0 place-items-center border",
                            copied === s ? "border-gold-500 text-gold-400" : "border-night-600 text-chalk-300",
                          )}
                        >
                          {copied === s ? <Check size={18} /> : <Copy size={18} />}
                        </span>
                      </button>
                      {warning && <div className="relative px-3.5 pb-3">{lengthWarning(s, "row")}</div>}
                      {open && (
                        <div className="relative space-y-2 border-t border-night-800 px-3.5 pb-2 pt-2">
                          <p className={cn("text-sm leading-relaxed", FIT_TONE[state])}>{fitText(text)}</p>
                          {nextSteps}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <button type="button" aria-expanded={allStyles} onClick={toggleStyles} className={cn(quietButton, "mt-2 -ml-2")}>
                <ChevronDown size={16} aria-hidden className={cn("transition-transform", allStyles && "rotate-180")} />
                {allStyles ? t("pages.nicknameUI.fewerStyles") : t("pages.nicknameUI.moreStyles", { n: hidden })}
              </button>
            </section>

            <div ref={preview} className="mt-6 scroll-mt-20 lg:sticky lg:top-20 lg:mt-0">
              <Card className="border-gold-500/30">
                <h2 className="text-xs uppercase tracking-wide text-chalk-500">
                  {t("pages.nicknameUI.previewTitle")} · {t(`pages.nicknameUI.style.${style}`)}
                </h2>
                <NamePlates text={selected} initial={Array.from(stylize(name, style))[0] ?? ""} />
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => ask(style, "preview")} className={primaryButton}>
                    {copied === style ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
                    {t("pages.nicknameUI.copy")}
                  </button>
                  <button type="button" onClick={share} className={secondaryButton}>
                    <Share2 size={18} aria-hidden />
                    {t("pages.nicknameUI.share")}
                  </button>
                </div>
                {confirming?.style === style && confirming.from === "preview" && (
                  <div className="mt-3">{lengthWarning(style, "preview")}</div>
                )}
                <p className="mt-3 text-sm text-chalk-300">
                  <span className="tabular-nums">{t("pages.nicknameUI.length", { n: number.format(length.codePoints) })}</span>
                  {length.utf16Units !== length.codePoints && (
                    <span className="text-chalk-500"> · {t("pages.nicknameUI.units", { u: number.format(length.utf16Units) })}</span>
                  )}
                </p>
                <p className={cn("mt-1 text-sm leading-relaxed", FIT_TONE[fit(selected)])}>{fitText(selected)}</p>
                <p className="mt-3 border-t border-night-800 pt-3 text-xs leading-relaxed text-chalk-500">
                  {t("pages.nicknameUI.rating")}
                </p>
                {last?.from === "preview" && <div className="mt-3 border-t border-night-800 pt-2">{nextSteps}</div>}
              </Card>
            </div>
          </div>

          <section aria-labelledby="presets-title">
            <h2 id="presets-title" className={sectionTitle}>
              {t("pages.nicknameUI.presetsTitle")}
            </h2>
            <p className="mt-1 text-sm text-chalk-500">{t("pages.nicknameUI.presetsLead")}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PRESETS.map((p) => {
                const active = p.style === style && p.decoration.key === decoration.key;
                return (
                  <li key={p.key}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => choosePreset(p)}
                      className={cn(tile(active), "flex min-h-24 w-full flex-col justify-between gap-2 p-3 text-left")}
                    >
                      <span className="block break-all font-sans text-lg leading-snug text-chalk-100">
                        {render(p.style, p.decoration)}
                      </span>
                      <span className={cn("block font-heading text-sm font-bold uppercase", active ? "text-gold-300" : "text-chalk-400")}>
                        {t(`pages.nicknameUI.preset.${p.key}`)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          {/* After a copy: the tool did its job, a quiet thanks under it. */}
          {last && <SupportCard placement="Nickname" />}
        </>
      )}

      {/* Copy confirmation: a live region that is always mounted, so its content gets announced. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      >
        {toast && (
          <p
            data-bottom-ui
            className={cn("max-w-full font-medium drop-shadow-[0_8px_18px_rgb(0_0_0/calc(0.55*var(--shadow-strength)))]", toast.invite && "pointer-events-auto")}
          >
            <Flash tone={toast.failed ? "error" : "ok"} className="py-1.5 pr-4">
              <span className="break-all">{toast.text}</span>
              {toast.invite && (
                <>
                  {" "}
                  <DiscordJoinLink
                    href={toast.invite}
                    placement="Toast"
                    context="nickname"
                    className="whitespace-nowrap font-semibold text-blurple-400 underline underline-offset-4 hover:text-azure-300"
                  >
                    {t("pages.nicknameUI.copiedDiscord")}
                  </DiscordJoinLink>
                </>
              )}
            </Flash>
          </p>
        )}
      </div>
      {discord.card}
    </div>
  );
}

/** Whether a style's result fits the guide's length, in a word and a sign: read before copying. */
function FitBadge({ id, fit: state }: { id: string; fit: Fit }) {
  const t = useT();
  const Icon = state === "ok" ? CircleCheck : TriangleAlert;
  return (
    <span id={id} className={cn("inline-flex items-center gap-1 font-semibold", FIT_TONE[state])}>
      <Icon size={13} aria-hidden />
      {t(`pages.nicknameUI.fit.${state}`)}
    </span>
  );
}

/**
 * The nickname as the game shows it, drawn in CSS: over the hero in a match
 * (name, level, health and mana bars) and on the profile card (framed avatar,
 * name). A likeness, not a capture: the game's own font may draw some
 * symbols differently, which the note under the preview says.
 */
function NamePlates({ text, initial }: { text: string; initial: string }) {
  const t = useT();
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      <figure className="bevel-sm relative overflow-hidden border border-night-700 bg-[radial-gradient(120%_100%_at_50%_110%,var(--color-night-700),var(--color-night-950)_70%)] px-4 pb-3 pt-6">
        <div className="mx-auto w-full max-w-[16rem]">
          <p className="break-all text-center font-sans text-lg font-semibold leading-snug text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.9),0_0_6px_rgb(0_0_0/0.6)]">
            {text}
          </p>
          <div aria-hidden className="mt-1 flex items-center gap-1">
            <span className="grid h-6 min-w-6 place-items-center border border-gold-500 bg-night-950 px-1 text-[0.7rem] font-bold tabular-nums text-gold-300">
              15
            </span>
            <span className="flex-1">
              <span className="relative block h-3 overflow-hidden border border-black/80 bg-night-950">
                <span className="absolute inset-y-0 left-0 w-4/5 bg-linear-to-b from-azure-300 to-azure-600" />
                <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_13px,rgb(0_0_0/0.55)_13px_14px)]" />
              </span>
              <span className="mt-0.5 block h-1.5 bg-night-950">
                <span className="block h-full w-3/5 bg-gold-400" />
              </span>
            </span>
          </div>
        </div>
        <figcaption className="mt-4 text-center text-[0.7rem] uppercase tracking-wide text-chalk-500">
          {t("pages.nicknameUI.plateBattle")}
        </figcaption>
      </figure>

      {/* On a phone, the match plate alone: the profile says the same, a screen lower. */}
      <figure className="bevel-sm hidden border border-night-700 bg-linear-to-br from-night-800 to-night-950 px-4 pb-3 pt-5 sm:block">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-full border-2 border-gold-400 bg-night-900 font-sans text-2xl font-bold text-gold-300 shadow-[0_0_0_3px_var(--color-night-950),0_0_14px_rgb(245_196_81/0.45)]"
          >
            {initial}
          </span>
          <p className="min-w-0 break-all font-sans text-xl font-semibold leading-snug text-chalk-100">{text}</p>
        </div>
        <figcaption className="mt-4 text-center text-[0.7rem] uppercase tracking-wide text-chalk-500">
          {t("pages.nicknameUI.plateProfile")}
        </figcaption>
      </figure>
    </div>
  );
}
