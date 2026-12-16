"use client";

import { useEffect, useRef } from "react";

/**
 * The phone's row of sections, scrolling sideways: brings the current one
 * into view, which the row alone would leave off screen. The links are the
 * server's; without JavaScript, the row still scrolls by hand.
 */
export function NavStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = row.current;
    const current = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (strip && current) strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
  });
  return (
    <div ref={row} className={className}>
      {children}
    </div>
  );
}
