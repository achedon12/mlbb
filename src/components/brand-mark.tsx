import { cn } from "@/lib/utils";

/**
 * Logo files live in `public/brand/`. Plain `<img>`: an SVG gains nothing from
 * the image optimiser. Decorative (`alt=""`): the link already carries the
 * site's name.
 */
export function BrandMark({
  size = "md",
  wordmark = true,
  className,
}: {
  size?: "sm" | "md";
  /** Show "MLBBDex" beside the mark. */
  wordmark?: boolean;
  className?: string;
}) {
  const height = size === "sm" ? 32 : 40;
  // The emblem (crystal in the winged crest) is drawn on a 216 × 208 box.
  const px = Math.round((height * 216) / 208);
  return (
    <span className={cn("flex shrink-0 items-center gap-2", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG at a fixed size: the optimiser has nothing to do */}
      <img
        src="/brand/emblem.svg"
        alt=""
        width={px}
        height={height}
        decoding="async"
        className="shrink-0 transition-transform duration-200 group-hover:-translate-y-px"
        style={{ width: px, height }}
      />
      {wordmark && <Wordmark className={size === "sm" ? "text-[1.35rem]" : "text-[1.6rem]"} />}
    </span>
  );
}

/** "MLBBDex" in the display face, with "Dex" in gold. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("display-caps leading-none tracking-[0.01em] text-chalk-100", className)}>
      MLBB<span className="text-gold-400">Dex</span>
    </span>
  );
}
