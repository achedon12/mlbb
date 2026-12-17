import Image from "next/image";
import type { ReactNode } from "react";
import type { DexPose } from "@/components/mascot";
import { cn } from "@/lib/utils";

/** Small brand states, server-safe (no hook). The full wait is `DexLoading`. */

/** Dex's head in a small bevelled medallion: the bust of a pose, for a flash or a status line. Decorative. */
export function DexHead({ pose = "victoire", size = 28, className }: { pose?: DexPose; size?: number; className?: string }) {
  return (
    <span aria-hidden className={cn("dex-head", className)} style={{ width: size, height: size }}>
      <Image src={`/mascot/dex-${pose}.webp`} alt="" width={size * 2} height={size * 2} sizes={`${size * 2}px`} loading="lazy" />
    </span>
  );
}

/** A small inline wait (a button, a status line): three slanted blades lighting up in turn, in the text's colour. */
export function BrandSpinner({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("brand-spin", className)}>
      <i />
      <i />
      <i />
    </span>
  );
}

/** A bevelled night shape the blade passes over, standing for content on its way. Size it with classes. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton", className)} />;
}

/** No live role of its own: the container holds `role="status"` or `aria-live`. */
export function Flash({ tone = "ok", children, className }: { tone?: "ok" | "error"; children: ReactNode; className?: string }) {
  return (
    <span className={cn("brand-flash", tone === "error" && "brand-flash-error", className)}>
      <DexHead pose={tone === "ok" ? "bravo" : "triste"} />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/**
 * Dex's head only, for screens that already show a full Dex. `DexNote`
 * (stage.tsx) is the full version.
 */
export function DexNotice({ pose = "surpris", tone = "info", title, children, role, className }: {
  pose?: DexPose;
  tone?: "info" | "error";
  title?: ReactNode;
  children?: ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  return (
    <div role={role} className={cn("dex-notice", tone === "error" && "dex-notice-error", className)}>
      <DexHead pose={pose} size={44} />
      <div className="min-w-0 flex-1 text-sm leading-relaxed text-chalk-300">
        {title && <p className="font-heading text-lg font-bold uppercase leading-tight text-chalk-100">{title}</p>}
        {children && <div className={cn(title && "mt-1")}>{children}</div>}
      </div>
    </div>
  );
}
