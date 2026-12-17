import { cn } from "@/lib/utils";

/**
 * Set on the visual itself so a screenshot carries the warning. Text passed in,
 * so server and client cards share it.
 */
export function ProvisionalBadge({ label, hint, className }: { label: string; hint?: string; className?: string }) {
  return (
    <span
      title={hint}
      className={cn(
        "bevel-sm pointer-events-none z-20 inline-block border border-gold-400/70 bg-night-950/90 px-1.5 py-0.5 font-heading text-[0.7rem] font-bold uppercase leading-none tracking-wide text-gold-300",
        className,
      )}
    >
      {label}
      {hint && <span className="sr-only"> : {hint}</span>}
    </span>
  );
}
