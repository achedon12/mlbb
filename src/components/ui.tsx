import type { CSSProperties } from "react";
import { Breadcrumb, type Crumb } from "@/components/breadcrumb";
import { Foldable } from "@/components/foldable";
import Link from "@/components/link";
import { PageLead } from "@/components/page-lead";
import type { Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One size everywhere (`type-section`); the lead is clamped to two lines on a phone. */
export function SectionTitle({
  children,
  lead,
  action,
  id,
}: {
  children: React.ReactNode;
  lead?: string;
  action?: { href: string; label: string };
  /** Id of the heading, for a section's `aria-labelledby`. */
  id?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-8">
      <div className="min-w-0">
        <h2 id={id} className="type-section text-chalk-100">{children}</h2>
        <div aria-hidden className="eclat mt-3 h-[3px] w-24" />
        {lead && <p className="mt-3 line-clamp-2 max-w-2xl text-sm text-chalk-400 sm:line-clamp-none sm:text-base">{lead}</p>}
      </div>
      {action && <ActionLink href={action.href}>{action.label}</ActionLink>}
    </div>
  );
}

/** "See all" link of a section: the condensed face, in gold, with its arrow. */
export function ActionLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 font-heading text-base font-bold uppercase text-gold-400 transition-colors hover:text-gold-300",
        className,
      )}
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
    </Link>
  );
}

/** For cells and bars that colour a tier rather than draw the crest. */
export const COLOR_TIER: Record<Tier, string> = {
  "S+": "bg-tier-splus text-night-950",
  S: "bg-tier-s text-night-950",
  A: "bg-tier-a text-night-950",
  B: "bg-tier-b text-night-950",
  C: "bg-tier-c text-chalk-100",
};

export function BadgeTier({ tier, size = "md", className }: { tier: Tier; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span data-tier={tier} className={cn("crest", size === "sm" && "crest-sm", size === "lg" && "crest-lg", className)}>
      {tier}
    </span>
  );
}

/** One per screen; `outline` draws a secondary figure. */
export function Score({
  value,
  unit,
  outline = false,
  className,
}: {
  value: React.ReactNode;
  unit?: string;
  outline?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("score inline-flex items-baseline", outline && "score-outline", className)}>
      {value}
      {unit && <span className="ml-[0.06em] text-[0.45em]">{unit}</span>}
    </span>
  );
}

/** Generic card: a bevelled night surface, no frame. */
export function Card({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("card border border-transparent", className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Compact on purpose so the first content shows on a phone's first screen; the
 * lead is handled by `PageLead`. Slots: `meta` (small facts), `actions`, and
 * `details` (a closed `Foldable` for method notes).
 */
export function PageHeader({
  title,
  lead,
  crumbs,
  icon,
  meta,
  actions,
  details,
  children,
}: {
  title: string;
  lead: string;
  /** Breadcrumb; by default, the page alone under the home page. */
  crumbs?: Crumb[];
  /** Visual placed before the title (item, emblem or spell icon). */
  icon?: React.ReactNode;
  /** Short facts shown as chips under the title; empty entries are dropped. */
  meta?: React.ReactNode[];
  /** Links or buttons of the page, on the title's line from `sm` up. */
  actions?: React.ReactNode;
  /** Method note, reading key or sources, folded closed under the lead. */
  details?: { label: string; content: React.ReactNode };
  children?: React.ReactNode;
}) {
  const h1 = <h1 className="display-caps text-[clamp(2.6rem,1.7rem+3.4vw,4.75rem)] text-chalk-100">{title}</h1>;
  const facts = meta?.filter(Boolean) ?? [];
  return (
    <div>
      <div className="page-wrap pb-6 pt-3 sm:pb-10 sm:pt-5">
        <Breadcrumb
          crumbs={crumbs ?? [{ name: title }]}
          className="mb-2.5 [&_ol]:flex-nowrap [&_ol]:px-2 [&_ol]:py-1 [&_ol]:text-xs sm:mb-3"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {icon ? (
            <div className="flex min-w-0 items-center gap-3">
              {icon}
              <div className="min-w-0">{h1}</div>
            </div>
          ) : (
            h1
          )}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        <div aria-hidden className="eclat mt-4 h-[3px] w-24" />
        <PageLead lead={lead} />
        {facts.length > 0 && (
          <ul className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-chalk-500">
            {facts.map((fact, i) => (
              <li key={i} className="bevel-sm bg-night-800 px-2 py-1 text-chalk-300">
                {fact}
              </li>
            ))}
          </ul>
        )}
        {details && (
          <Foldable label={details.label} className="mt-4 max-w-2xl">
            {details.content}
          </Foldable>
        )}
        {children}
      </div>
      <div aria-hidden className="eclat-rule" />
    </div>
  );
}

export function Gauge({
  value,
  max = 10,
  text,
  accent = false,
}: {
  value: number;
  max?: number;
  /** Displayed value, already formatted for the locale (an average with decimals). */
  text?: string;
  /** Lit notches in the hero's colour (`--hero-accent`, hero page), which a cascade lights one by one. */
  accent?: boolean;
}) {
  const part = Math.max(0, Math.min(1, value / max));
  // Ten slanted notches, like the game's own rating bars.
  const lit = Math.round(part * 10);

  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="flex flex-1 gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            style={accent && i < lit ? ({ "--n": i } as CSSProperties) : undefined}
            className={cn(
              "h-2 flex-1 -skew-x-[25deg]",
              i < lit
                ? accent
                  ? "gauge-lit gauge-accent"
                  : part >= 0.8 ? "bg-gold-400" : "bg-chalk-300"
                : "bg-night-700",
            )}
          />
        ))}
      </span>
      <span className="w-6 shrink-0 text-right text-xs tabular-nums text-chalk-300">
        {text ?? value}
      </span>
      {/* "/ 10" reads the same in every language: the gauge is also used outside client components. */}
      <span className="sr-only">/ {max}</span>
    </span>
  );
}
