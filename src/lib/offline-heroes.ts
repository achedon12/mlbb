/** Mirrors `CACHE_HEROES` and `HERO_PATH` in `public/sw.js`, which cannot import it. */
export const HERO_CACHE = "heros-v2";
export const HERO_PAGE = /^\/(?:[a-z]{2,3}\/)?heroes\/(?!free-rotation\/?$)[a-z0-9-]+\/?$/;

type Connection = { saveData?: boolean; effectiveType?: string };

/** Data Saver on, or a 2G link: nothing is downloaded ahead for offline use. */
export function frugalNetwork(): boolean {
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  return !!connection?.saveData || /(?:^|-)2g$/.test(connection?.effectiveType ?? "");
}
