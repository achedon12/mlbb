/**
 * Undoes the page gutter so the cut card at the right shows there is more. The
 * 1 px padding keeps hover lift and focus ring from being clipped; `relative`
 * contains the cards' `sr-only` texts, which otherwise widen the page.
 */
export const SCROLL_ROW =
  "relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] -mx-[clamp(1rem,0.4rem+2.4vw,3rem)] px-[clamp(1rem,0.4rem+2.4vw,3rem)] scroll-px-[clamp(1rem,0.4rem+2.4vw,3rem)] lg:mx-0 lg:overflow-visible lg:px-0";
