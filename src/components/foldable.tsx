import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A `<details>` closed by default: content stays in the document for crawlers
 * and opens without JavaScript. No animated height, so nothing moves on load.
 */
export function Foldable({
  label,
  open = false,
  id,
  className,
  onToggle,
  children,
}: {
  /** Summary line, always visible ("Method and sources"). */
  label: string;
  /** Open on load; closed by default, which is the point of the component. */
  open?: boolean;
  id?: string;
  className?: string;
  /** Opened or closed, for a client caller that mounts its content on the first opening. */
  onToggle?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <details
      id={id}
      open={open}
      onToggle={onToggle && ((e) => onToggle(e.currentTarget.open))}
      className={cn("foldable bevel group border border-night-700/70 bg-night-900/60", className)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-heading text-sm font-bold text-gold-400 outline-none transition-colors hover:text-gold-500 focus-visible:ring-2 focus-visible:ring-gold-400 sm:text-base [&::-webkit-details-marker]:hidden">
        <span>{label}</span>
        <ChevronDown
          size={18}
          aria-hidden
          className="shrink-0 text-chalk-500 transition-transform duration-150 group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-night-800 px-4 py-4 text-sm leading-relaxed text-chalk-300">{children}</div>
    </details>
  );
}
