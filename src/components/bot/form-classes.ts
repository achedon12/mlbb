import { cn } from "@/lib/utils";

/**
 * The look of form controls, shared by the dashboard and the admin panels.
 * Apart from any component: a server component that imports a constant from
 * a "use client" module gets a reference, not the text.
 */

/** A select or text field: 16 px text (no zoom on phones), 44 px tall. */
export const FIELD =
  "bevel-sm min-h-11 w-full border border-night-600 bg-night-850 px-3 py-2 text-base text-chalk-100 transition-colors hover:border-night-600 focus-visible:border-gold-400 disabled:cursor-not-allowed disabled:opacity-60";
export const LABEL = "block text-sm font-semibold text-chalk-200";
export const HELP = "text-sm leading-relaxed text-chalk-400";
export const BUTTON =
  "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
export const PRIMARY = cn(BUTTON, "bg-gold-400 text-night-950 hover:bg-gold-300");
export const SECONDARY = cn(BUTTON, "border border-night-600 bg-night-800 text-chalk-100 hover:border-gold-500/70 hover:bg-night-700");
