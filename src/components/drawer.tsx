"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useT } from "@/i18n/provider";

/**
 * Mobile bottom sheet: overlay, scroll lock, closes on cross, overlay tap or
 * Escape. Hidden from `lg`.
 */
export function Drawer({
  title,
  onClose,
  labelClose,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Label of the cross; "Close" by default. */
  labelClose?: string;
  children: React.ReactNode;
}) {
  const t = useT();
  // The close handler may change on every render: keep the latest without
  // reinstalling the listeners.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <div className="lg:hidden">
      <div
        aria-hidden
        onClick={() => close.current()}
        className="fixed inset-0 z-50 bg-night-950/70 backdrop-blur-sm"
      />
      <div
        data-bottom-ui
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="drawer fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-night-700 bg-night-900 pb-[env(safe-area-inset-bottom)] shadow-2xl shadow-black/60"
      >
        <div className="sticky top-0 z-10 flex justify-center bg-night-900 pb-1 pt-2.5">
          <span aria-hidden className="h-1 w-10 rounded-full bg-night-600" />
        </div>
        <button
          type="button"
          autoFocus
          onClick={() => close.current()}
          aria-label={labelClose ?? t("common.close")}
          className="absolute right-3 top-2 z-10 grid size-9 place-items-center text-chalk-500 transition-colors hover:text-chalk-100"
        >
          <X size={18} aria-hidden />
        </button>
        {children}
      </div>
    </div>
  );
}
