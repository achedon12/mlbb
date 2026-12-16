import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import { Dex } from "@/components/mascot";
import type { T } from "@/i18n/translations";

/**
 * The two daily games as picture tiles, two `<li>` for the list of a "what
 * next" block. Their links carry `data-track`, counted by the `ClickTrack`
 * around them.
 */
export function GameTiles({ t, silhouette }: { t: T; silhouette: string | null }) {
  return (
    <>
        <li>
          <Link
            href="/mlbbdle"
            data-track="Also see"
            data-track-name="mlbbdle"
            className="group bevel-lg flex h-full items-end justify-between gap-3 bg-night-900 p-4 transition-colors hover:bg-night-850"
          >
            <span>
              <span className="block font-heading text-lg font-bold text-chalk-100 group-hover:text-gold-300">{t("nav.mlbbdle.label")}</span>
              <span className="block text-sm text-chalk-400">{t("nav.mlbbdle.desc")}</span>
            </span>
            {/* A hero's silhouette: the game is guessing who it is. */}
            {silhouette && (
              <LightImage src={silhouette} alt="" width={56} height={90} className="h-[90px] w-14 shrink-0 object-cover object-top brightness-0 invert-[.25]" />
            )}
          </Link>
        </li>
        <li>
          <Link
            href="/quiz"
            data-track="Also see"
            data-track-name="quiz"
            className="group bevel-lg flex h-full items-end justify-between gap-3 bg-night-900 p-4 transition-colors hover:bg-night-850"
          >
            <span>
              <span className="block font-heading text-lg font-bold text-chalk-100 group-hover:text-gold-300">{t("nav.quiz.label")}</span>
              <span className="block text-sm text-chalk-400">{t("nav.quiz.desc")}</span>
            </span>
            <Dex pose="idee" height={90} still className="shrink-0" />
          </Link>
        </li>
    </>
  );
}
