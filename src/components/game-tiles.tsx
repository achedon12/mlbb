import Link from "@/components/link";
import { Dex, type DexPose } from "@/components/mascot";
import type { T } from "@/i18n/translations";

/**
 * Two game tiles, two `<li>` for the list of a "what next" block: MLBBdle,
 * the most played, and the page of all daily games. Their links carry
 * `data-track`, counted by the `ClickTrack` around them.
 */
const TILES: { key: string; pose: DexPose }[] = [
  { key: "mlbbdle", pose: "reflexion" },
  { key: "games", pose: "idee" },
];

export function GameTiles({ t }: { t: T }) {
  return TILES.map(({ key, pose }) => (
    <li key={key}>
      <Link
        href={`/${key}`}
        data-track="Also see"
        data-track-name={key}
        className="group bevel-lg flex h-full items-end justify-between gap-3 bg-night-900 p-4 transition-colors hover:bg-night-850"
      >
        <span>
          <span className="block font-heading text-lg font-bold text-chalk-100 group-hover:text-gold-300">{t(`nav.${key}.label`)}</span>
          <span className="block text-sm text-chalk-400">{t(`nav.${key}.desc`)}</span>
        </span>
        <Dex pose={pose} height={90} still className="shrink-0" />
      </Link>
    </li>
  ));
}
