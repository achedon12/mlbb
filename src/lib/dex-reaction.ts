import type { DexPose } from "@/components/mascot";
import type { T } from "@/i18n/translations";
import type { Tier } from "@/lib/types";

/** Nothing between the top and the foot of the tier list, where a line would only be noise. */
export function dexReaction(t: T, name: string, tier: Tier): { pose: DexPose; text: string } | null {
  if (tier === "S+" || tier === "S") return { pose: "victoire", text: t("dex.heroTop", { name, tier }) };
  if (tier === "C") return { pose: "surpris", text: t("dex.heroLow", { name }) };
  return null;
}
