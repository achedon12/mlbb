"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";
import { useLocale, useT } from "@/i18n/provider";
import { loadIndex } from "@/lib/search-load";

/** Window event that opens the dialog, for triggers outside the header. */
export const OPEN_SEARCH_EVENT = "mlbbdex:open-search";

const loadDialog = () => import("./search-dialog");
const SearchDialog = dynamic(() => loadDialog().then((m) => m.SearchDialog), { ssr: false });

/** The header's search button and shortcuts; the dialog and its index load on first use. */
export function GlobalSearch() {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // The search under way, for the keyboard shortcuts that close the dialog.
  const abandon = useRef<() => void>(() => {});

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        abandon.current();
        setOpen((o) => !o);
      } else if (e.key === "Escape") {
        abandon.current();
        setOpen(false);
      }
    };
    // A button elsewhere on the page (the home page search) opens the same dialog.
    const request = () => setOpen(true);
    window.addEventListener("keydown", shortcut);
    window.addEventListener(OPEN_SEARCH_EVENT, request);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener(OPEN_SEARCH_EVENT, request);
    };
  }, []);

  const warm = () => {
    void loadIndex(locale);
    void loadDialog();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        // The dialog and the index start loading as soon as the button is aimed
        // at, so the first letter typed already has its suggestions.
        onPointerEnter={warm}
        onFocus={warm}
        onTouchStart={warm}
        aria-label={t("search.open")}
        aria-keyshortcuts="Control+K Meta+K"
        className="bevel-sm flex h-9 min-w-9 shrink-0 max-sm:h-11 max-sm:min-w-11 items-center justify-center gap-2 bg-night-800 px-2 text-sm text-chalk-300 transition-colors hover:bg-night-700 hover:text-gold-300 active:translate-y-px sm:px-2.5"
      >
        <Search size={16} aria-hidden />
        <span className="hidden 2xl:inline">{t("search.open")}</span>
        <kbd className="hidden bg-night-950/60 px-1 text-[0.7rem] text-chalk-500 2xl:inline">Ctrl K</kbd>
      </button>

      {open && <SearchDialog triggerRef={trigger} abandonRef={abandon} onClose={() => setOpen(false)} />}
    </>
  );
}
