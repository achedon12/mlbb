import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { Dex } from "@/components/mascot";
import { toolArt } from "@/components/tool-art";
import type { Entry } from "@/lib/sections";
import { cn } from "@/lib/utils";
import "./tools.css";

/**
 * One tool of the menu: its hero's artwork as the cover, the name over it in
 * the display face, the promise in a line and the way in. The marquee card is
 * taller; a game's card has Dex in its corner, in the game's pose.
 */
export function ArcadeCard({
  entry: { href, icon: Icon },
  label,
  desc,
  cta,
  size = "tool",
}: {
  entry: Entry;
  label: string;
  desc: string;
  cta: string;
  size?: "marquee" | "game" | "tool";
}) {
  const { art, dex } = toolArt(href);
  return (
    <Link
      href={href}
      className={cn(
        "arcade-card group h-full p-4 sm:p-5",
        size === "marquee" && "min-h-[19rem] sm:min-h-[24rem] sm:p-8",
        size === "game" && "min-h-[11rem] sm:min-h-[13rem] lg:min-h-0",
        size === "tool" && "min-h-[12rem] p-3 sm:min-h-[15rem]",
      )}
    >
      {art && (
        <span aria-hidden className="arcade-card-art">
          <Image
            src={art}
            alt=""
            fill
            sizes={size === "marquee" ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"}
            className="object-cover object-[60%_22%]"
          />
        </span>
      )}
      {size === "game" && (
        // Inside the card's link: `inert`, so Dex's own button is neither
        // focusable nor a button nested in a link.
        <span aria-hidden inert className="absolute bottom-2 right-2 sm:bottom-3 sm:right-4">
          <Dex pose={dex} height={120} still />
        </span>
      )}
      <span className={cn("relative block min-w-0", size === "game" && "pr-24")}>
        <span aria-hidden className="bevel-sm mb-2 grid size-9 place-items-center bg-gold-400 text-night-950 sm:mb-3 sm:size-10">
          <Icon size={20} />
        </span>
        <span
          className={cn(
            "display-caps block text-chalk-100 transition-colors group-hover:text-gold-300",
            size === "marquee" ? "text-[clamp(3rem,2rem+4vw,5.5rem)]" : size === "game" ? "text-[2rem] sm:text-[2.4rem]" : "text-[1.45rem] sm:text-[2.4rem]",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "mt-2 block max-w-md text-chalk-200",
            size === "marquee" ? "text-base sm:text-lg" : size === "game" ? "text-sm" : "line-clamp-3 text-xs sm:line-clamp-none sm:text-sm",
          )}
        >
          {" "}
          {desc}
        </span>
        <span
          aria-hidden
          className={cn("arcade-go btn btn-primary btn-sm pointer-events-none mt-4", size === "tool" && "max-sm:hidden")}
        >
          {cta}
          <ArrowRight size={15} />
        </span>
      </span>
    </Link>
  );
}
