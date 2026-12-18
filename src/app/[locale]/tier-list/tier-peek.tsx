"use client";

import { createContext, useContext, useId, useRef, type ReactNode } from "react";
import { ChevronRight, Info, X } from "lucide-react";
import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import { trackEvent } from "@/lib/analytics";
import { usualIcon, usualItemImage } from "@/lib/tier-list-filters";
import { cn } from "@/lib/utils";
import "@/components/meta/meta.css";

export const CATEGORY = "Tier list";

/** Slugs only: names and pictures come once from the page's `PeekDict`. */
export interface PeekData {
  c: string[];
  i: string[];
}

/** `icon` and `image` only when they are not at their usual address. */
export interface PeekDict {
  heroes: Record<string, { name: string; icon?: string | null }>;
  items: Record<string, { name: string; image?: string | null }>;
}

export interface LabelsPeek {
  open: string;
  close: string;
  counters: string;
  items: string;
  full: string;
  win: string;
  ban: string;
  pick: string;
}

/** Same breakpoint as the stylesheet: below it, the preview is a bottom sheet. */
const ANCHORED = "(min-width: 40rem)";
const HOVER = "(hover: hover) and (pointer: fine)";
const ROOM_BELOW = 300;
const WIDTH = 320;

const PeekContext = createContext<{ dict: PeekDict; labels: LabelsPeek } | null>(null);

/** One dictionary and one set of labels for every tier of the page, rather than a copy per tier. */
export function PeekProvider({ dict, labels, children }: { dict: PeekDict; labels: LabelsPeek; children: ReactNode }) {
  return <PeekContext.Provider value={{ dict, labels }}>{children}</PeekContext.Provider>;
}

/** Whether the previews can be shown: false outside a `PeekProvider`. */
export const usePeekReady = () => useContext(PeekContext) !== null;

/** A tier list hero with a native-popover preview; the hero link stays the main target. */
export function PeekItem({
  slug,
  name,
  rates,
  peek,
  variant,
  children,
}: {
  slug: string;
  name: string;
  rates: { win: string; ban: string; pick: string };
  peek: PeekData;
  variant: "tile" | "line";
  children: ReactNode;
}) {
  const { dict, labels } = useContext(PeekContext)!;
  const id = useId();
  const item = useRef<HTMLLIElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const by = useRef<"hover" | "click" | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const isOpen = () => panel.current?.matches(":popover-open") ?? false;

  const hoverable = (e: React.PointerEvent) =>
    e.pointerType === "mouse" && window.matchMedia(HOVER).matches && window.matchMedia(ANCHORED).matches;

  const onEnter = (e: React.PointerEvent) => {
    if (!hoverable(e)) return;
    clear();
    if (isOpen()) return;
    timer.current = setTimeout(() => {
      if (isOpen()) return;
      by.current = "hover";
      panel.current?.showPopover();
      trackEvent(CATEGORY, "Preview hovered", slug);
    }, 450);
  };
  const onLeave = (e: React.PointerEvent) => {
    if (!hoverable(e)) return;
    clear();
    timer.current = setTimeout(() => {
      if (by.current === "hover" && isOpen()) panel.current?.hidePopover();
    }, 250);
  };

  const place = () => {
    const li = item.current;
    const el = panel.current;
    if (!li || !el) return;
    if (!window.matchMedia(ANCHORED).matches) {
      el.style.removeProperty("--peek-top");
      el.style.removeProperty("--peek-left");
      el.removeAttribute("data-above");
      return;
    }
    const r = li.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - WIDTH, window.innerWidth - WIDTH - 8));
    const above = window.innerHeight - r.bottom < ROOM_BELOW && r.top > ROOM_BELOW;
    el.style.setProperty("--peek-left", `${left}px`);
    el.style.setProperty("--peek-top", `${above ? r.top - 6 : r.bottom + 6}px`);
    el.toggleAttribute("data-above", above);
  };

  const onBeforeToggle = (e: React.ToggleEvent<HTMLDivElement>) => {
    if (e.newState === "open") {
      place();
      if (window.matchMedia(ANCHORED).matches) {
        window.addEventListener("scroll", () => panel.current?.hidePopover(), { once: true, passive: true });
      }
    } else {
      by.current = null;
      clear();
    }
  };

  const icon = (s: string) => {
    const known = dict.heroes[s];
    return known?.icon === undefined ? usualIcon(s) : known.icon;
  };

  return (
    <li ref={item} className="tl-peek-item" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      {children}
      <button
        type="button"
        popoverTarget={id}
        aria-label={labels.open.replace("{name}", name)}
        title={labels.open.replace("{name}", name)}
        className={cn("tl-peek-button", variant === "tile" ? "is-tile" : "is-line")}
        onClick={() => {
          if (isOpen()) return;
          by.current = "click";
          trackEvent(CATEGORY, "Preview opened", slug);
        }}
      >
        <Info aria-hidden className="size-4.5" />
      </button>

      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={labels.open.replace("{name}", name)}
        className="tl-peek"
        onBeforeToggle={onBeforeToggle}
      >
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/heroes/${slug}`}
            data-track="Preview hero"
            data-track-name={slug}
            className="display-caps text-2xl text-chalk-100 transition-colors hover:text-gold-300"
          >
            {name}
          </Link>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label={labels.close}
            className="tl-peek-close"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>

        <dl className="tl-peek-rates">
          <div>
            <dt>{labels.win}</dt>
            <dd className="text-gold-400">{rates.win}</dd>
          </div>
          <div>
            <dt>{labels.ban}</dt>
            <dd>{rates.ban}</dd>
          </div>
          <div>
            <dt>{labels.pick}</dt>
            <dd>{rates.pick}</dd>
          </div>
        </dl>

        {peek.c.length > 0 && (
          <div className="mt-3">
            <p className="tl-peek-label">{labels.counters}</p>
            <ul className="mt-1.5 flex flex-wrap gap-2">
              {peek.c.map((s) => {
                const src = icon(s);
                const counterName = dict.heroes[s]?.name ?? s;
                return (
                  <li key={s}>
                    <Link
                      href={`/heroes/${s}`}
                      data-track="Preview counter"
                      data-track-name={s}
                      className="tl-peek-chip"
                    >
                      {src ? (
                        <LightImage src={src} alt="" width={28} height={28} className="bevel-sm size-7 object-cover" />
                      ) : null}
                      <span className="truncate">{counterName}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {peek.i.length > 0 && (
          <div className="mt-3">
            <p className="tl-peek-label">{labels.items}</p>
            <ul className="mt-1.5 grid grid-cols-3 gap-2">
              {peek.i.map((s) => {
                const o = dict.items[s];
                const image = o && o.image === undefined ? usualItemImage(s) : o?.image;
                return (
                  <li key={s}>
                    <Link
                      href={`/items/${s}`}
                      data-track="Preview item"
                      data-track-name={s}
                      className="tl-peek-item-link"
                    >
                      {image ? (
                        <LightImage src={image} alt="" width={40} height={40} className="size-10 object-contain" />
                      ) : (
                        <span aria-hidden className="size-10 bg-night-800" />
                      )}
                      <span className="line-clamp-2 text-center text-[0.7rem] leading-tight text-chalk-300">
                        {o?.name ?? s}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <Link
          href={`/heroes/${slug}`}
          data-track="Full guide"
          data-track-name={slug}
          className="btn btn-primary mt-4 w-full"
        >
          {labels.full}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      </div>
    </li>
  );
}
