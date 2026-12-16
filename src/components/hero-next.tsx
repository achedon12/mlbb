import Link from "@/components/link";
import { LightImage } from "@/components/light-image";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { visualItem } from "@/lib/build-visuals";
import { buildsPlayed, counters, heroesBySlug } from "@/lib/data";
import { duosOf } from "@/lib/duos";
import { heroGallery } from "@/lib/hero-skins";
import { coreItemsFor, countersFor } from "@/lib/tier-list-extras";

/** Pictures per card. */
const SHOWN = 3;

/**
 * The end of a hero sub-page: the hero's other pages, each with what it
 * answers already showing (the key items, the faces of its counters and
 * partners, its skins). The page being read is left out.
 */
export function HeroNext({ slug, locale, current }: { slug: string; locale: Locale; current: string }) {
  const h = heroesBySlug.get(slug);
  if (!h) return null;
  const t = createT(locale);
  const base = `/heroes/${slug}`;
  const known = (s: string) => heroesBySlug.has(s);
  const face = (s: string) => {
    const other = heroesBySlug.get(s)!;
    return { image: other.images.icon ?? other.images.portrait, name: other.name };
  };
  const byRank = duosOf(slug);
  const partners = (byRank.all ?? byRank.mythic ?? Object.values(byRank)[0])?.best ?? [];

  const cards = [
    {
      id: "builds",
      href: `${base}#builds`,
      title: t("pages.heroDetail.tab.builds"),
      detail: t("pages.heroDetail.glance.build"),
      pictures: coreItemsFor(buildsPlayed[slug], h.lanes, null, "all", SHOWN).map((name) => ({ image: visualItem(name).image, name })),
    },
    {
      id: "counters",
      href: `${base}/counters`,
      title: t("pages.heroDetail.tab.counters"),
      detail: t("pages.heroDetail.glance.counteredBy"),
      pictures: countersFor(counters[slug], "all", known, SHOWN).map(face),
    },
    {
      id: "duos",
      href: `${base}/duos`,
      title: t("pages.heroDetail.duosShort"),
      detail: t("pages.duos.bestShort"),
      pictures: partners.map((d) => d.slug).filter(known).slice(0, SHOWN).map(face),
    },
    {
      id: "skins",
      href: `${base}/skins`,
      title: t("pages.heroDetail.tab.skins"),
      detail: t("pages.heroSkins.sheetLink", { n: heroGallery(h).total }),
      pictures: heroGallery(h).skins.filter((s) => s.portrait).slice(-SHOWN).map((s) => ({ image: s.portrait, name: s.name })),
    },
  ].filter((c) => c.href !== current && c.pictures.some((p) => p.image));
  if (cards.length === 0) return null;

  return (
    <section aria-labelledby="hero-next" className="mb-10 mt-12 border-t border-night-800 pt-8">
      <h2 id="hero-next" className="type-section text-chalk-100">
        {t("pages.heroDetail.nextTitle", { name: h.name })}
      </h2>
      <div aria-hidden className="eclat mt-3 h-[3px] w-24" />
      <ul className="mt-5 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
        {cards.map((c) => (
          <li key={c.id}>
            <Link
              href={c.href}
              data-track="Subpage next"
              data-track-name={c.id}
              className="group bevel-sm flex h-full items-center gap-3 bg-night-900 p-3 transition-colors hover:bg-night-850"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-lg font-bold text-chalk-100 group-hover:text-gold-300">{c.title}</span>
                <span className="block text-xs text-chalk-400">{c.detail}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                {c.pictures.map((p) =>
                  p.image ? (
                    <LightImage
                      key={p.name}
                      src={p.image}
                      alt={p.name}
                      width={44}
                      height={44}
                      className="bevel-sm size-11 bg-night-800 object-cover object-top"
                    />
                  ) : null,
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
