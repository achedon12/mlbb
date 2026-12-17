"use client";

import { Children, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RoundTab {
  /** Small line above the name ("Upper bracket"), or nothing. */
  side?: string | null;
  name: string;
  /** Marks the round being played or the next one. */
  current?: boolean;
}

/**
 * One round at a time, for a phone (and for long lists of weeks): a strip of
 * tabs that scrolls sideways, the selected round's matches under it, and
 * previous / next buttons at the bottom so the reader goes through the
 * tournament like a broadcast. The panels are drawn on the server; this only
 * shows one. Keyboard: arrows, Home and End move between tabs (ARIA tabs).
 */
export function RoundTabs({
  tabs,
  initial,
  label,
  previous,
  next,
  children,
  className,
}: {
  tabs: RoundTab[];
  initial: number;
  /** Accessible name of the tab list. */
  label: string;
  previous: string;
  next: string;
  children: ReactNode;
  className?: string;
}) {
  const [selected, setSelected] = useState(initial);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  const panels = Children.toArray(children);

  /** Brings a tab into view by scrolling the strip only (never the page). */
  const reveal = (i: number, behavior: ScrollBehavior) => {
    const button = refs.current[i];
    const box = strip.current;
    if (!button || !box || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2, behavior });
  };

  // The round opened first may sit far along the strip (a grand final): show it.
  useEffect(() => {
    reveal(initial, "instant");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = (i: number, focus = false) => {
    const target = Math.max(0, Math.min(tabs.length - 1, i));
    setSelected(target);
    if (focus) refs.current[target]?.focus({ preventScroll: true });
    reveal(target, "smooth");
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowRight: selected + 1, ArrowLeft: selected - 1, Home: 0, End: tabs.length - 1 };
    if (event.key in moves) {
      event.preventDefault();
      select(moves[event.key], true);
    }
  };

  // A single round needs no tabs: its name, then its matches.
  if (tabs.length === 1) {
    return (
      <div className={className}>
        <h4 className="font-heading text-sm font-bold uppercase text-gold-400">
          {tabs[0].side && <span className="mr-2 text-chalk-400">{tabs[0].side}</span>}
          {tabs[0].name}
        </h4>
        <div className="mt-3">{panels[0]}</div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div
        ref={strip}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="relative -mx-4 flex snap-x scroll-px-4 gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:scroll-px-0 sm:px-0"
      >
        {tabs.map((tab, i) => {
          const active = i === selected;
          return (
            <button
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={active}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={active ? 0 : -1}
              onClick={() => select(i)}
              className={cn(
                "bevel-sm relative flex min-h-11 shrink-0 snap-start flex-col items-start justify-center px-3.5 py-1.5 text-left transition-colors",
                active ? "bg-gold-400 text-night-950" : "bg-night-850 text-chalk-300 hover:bg-night-800 hover:text-chalk-100",
              )}
            >
              {tab.side && (
                <span className={cn("text-[10px] font-semibold uppercase leading-tight tracking-wide", active ? "text-night-950/70" : "text-chalk-500")}>
                  {tab.side}
                </span>
              )}
              <span className="whitespace-nowrap font-heading text-sm font-bold uppercase leading-tight">{tab.name}</span>
              {tab.current && (
                <span
                  aria-hidden
                  className={cn("absolute right-1.5 top-1.5 size-1.5 rounded-full", active ? "bg-night-950" : "bg-blood-400")}
                />
              )}
            </button>
          );
        })}
      </div>
      {panels.map((panel, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== selected}
          className="mt-3"
        >
          {panel}
        </div>
      ))}
      {tabs.length > 1 && (
        <div className="mt-4 flex justify-between gap-3">
          <button
            type="button"
            onClick={() => select(selected - 1)}
            disabled={selected === 0}
            className="btn btn-secondary btn-sm min-h-11 gap-1 px-3 disabled:invisible"
          >
            <ChevronLeft size={18} aria-hidden />
            <span className="max-w-[9rem] truncate">{tabs[selected - 1] ? tabs[selected - 1].name : previous}</span>
            <span className="sr-only">({previous})</span>
          </button>
          <button
            type="button"
            onClick={() => select(selected + 1)}
            disabled={selected === tabs.length - 1}
            className="btn btn-secondary btn-sm min-h-11 gap-1 px-3 disabled:invisible"
          >
            <span className="sr-only">({next})</span>
            <span className="max-w-[9rem] truncate">{tabs[selected + 1] ? tabs[selected + 1].name : next}</span>
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
