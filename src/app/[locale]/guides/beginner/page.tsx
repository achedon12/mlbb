import type { Metadata } from "next";
import Image from "next/image";
import { BeginnerProgress, StepDone } from "@/components/beginner-path";
import Link from "@/components/link";
import { PageHeader } from "@/components/ui";
import { LOCALE_HTML, type Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { metaPage } from "@/i18n/seo";
import { createT, messagesPage } from "@/i18n/translations";
import { easyHeroes, emblemPage, laneKits } from "@/lib/beginner-path";
import { BEGINNER_STEPS, type BeginnerStep } from "@/lib/beginner-progress";
import { keyChoice, visualItem } from "@/lib/build-visuals";
import { allHeroes, itemsFor } from "@/lib/data";
import { LANES } from "@/lib/draft";
import { guide, guideOfLane } from "@/lib/guides";
import { serializeJsonLd } from "@/lib/html";
import { site } from "@/lib/site";
import { rateBySlug } from "@/lib/tier-list";
import { spellSheets, textChoice } from "@/lib/usage-sheets";
import type { Lane } from "@/lib/types";

type Params = { params: Promise<{ locale: Locale }> };

const PATH = "/guides/beginner";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.beginner.metaTitle"),
    description: t("pages.beginner.metaDescription"),
    path: PATH,
    type: "article",
    keywords: t("pages.beginner.keywords").split(",").map((k) => k.trim()),
  });
}

const H2 = "display-caps text-[clamp(2rem,1.5rem+1.6vw,2.9rem)] text-chalk-100 outline-none";
const H3 = "font-heading text-lg font-bold uppercase text-chalk-100";
const PROSE = "max-w-3xl space-y-3 text-sm leading-relaxed text-chalk-300 sm:text-base";
const LINK = "font-semibold text-gold-400 underline-offset-4 hover:text-gold-300 hover:underline";

export default async function BeginnerPage({ params }: Params) {
  const { locale } = await params;
  const t = createT(locale);
  const easy = easyHeroes(allHeroes, (slug) => rateBySlug.get(slug)?.win ?? null);
  const kits = laneKits();
  const items = itemsFor(locale);
  const itemName = (slug: string | null, fallback: string) => (slug && items.find((o) => o.slug === slug)?.name) || fallback;
  const objectives = guide("jungle-objectives", locale);
  const laning = guide("laning-phase", locale);

  const laneName = (lane: Lane) => t(`lanes.${lane}`);

  const steps: { id: BeginnerStep; title: string; content: React.ReactNode }[] = [
    {
      id: "roles",
      title: t("pages.beginner.steps.roles.title"),
      content: (
        <>
          <div className={PROSE}>
            <p>{t("pages.beginner.steps.roles.body")}</p>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LANES.map((lane) => {
              const g = guideOfLane(lane, locale);
              return (
                <li key={lane} className="bevel border border-night-800 bg-night-900/60 p-4">
                  <h3 className={H3}>{laneName(lane)}</h3>
                  <p className="mt-2 text-sm text-chalk-300">{t(`pages.beginner.lanes.${lane}`)}</p>
                  {g && (
                    <Link href={`/guides/${g.slug}`} className={`mt-3 inline-flex min-h-11 items-center text-sm ${LINK}`}>
                      {t("pages.beginner.laneGuide", { lane: laneName(lane) })}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ),
    },
    {
      id: "heroes",
      title: t("pages.beginner.steps.heroes.title"),
      content: (
        <>
          <div className={PROSE}>
            <p>{t("pages.beginner.steps.heroes.body")}</p>
            <p className="text-chalk-400">{t("pages.beginner.steps.heroes.rule", { n: 3 })}</p>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            {LANES.map((lane) => (
              <section key={lane} aria-labelledby={`easy-${lane}`}>
                <h3 id={`easy-${lane}`} className={H3}>
                  {laneName(lane)}
                </h3>
                <ul className="mt-3 space-y-2">
                  {easy[lane].map((h) => (
                    <li key={h.slug}>
                      <Link href={`/heroes/${h.slug}`} className="bevel-sm group flex items-center gap-3 border border-night-800 bg-night-900/60 p-2 hover:border-gold-500/60">
                        <span className="relative size-12 shrink-0 overflow-hidden bg-night-800">
                          {(h.images.icon ?? h.images.portrait) && (
                            <Image src={(h.images.icon ?? h.images.portrait)!} alt="" fill sizes="48px" className="object-cover object-top" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-chalk-100 group-hover:text-gold-300">{h.name}</span>
                          <span className="block text-xs text-chalk-400">
                            {t("pages.beginner.difficulty", { n: h.ratings.difficulty ?? 0 })}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-5 text-sm">
            <Link href="/heroes" className={LINK}>
              {t("pages.beginner.allHeroes")}
            </Link>
          </p>
        </>
      ),
    },
    {
      id: "items",
      title: t("pages.beginner.steps.items.title"),
      content: (
        <>
          <div className={PROSE}>
            <p>{t("pages.beginner.steps.items.body")}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t("pages.beginner.steps.items.tip1")}</li>
              <li>{t("pages.beginner.steps.items.tip2")}</li>
              <li>{t("pages.beginner.steps.items.tip3")}</li>
            </ul>
            <p className="text-chalk-400">{t("pages.beginner.steps.items.rule")}</p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {LANES.map((lane) => (
              <section key={lane} aria-labelledby={`items-${lane}`}>
                <h3 id={`items-${lane}`} className={H3}>
                  {laneName(lane)}
                </h3>
                <ul className="mt-3 space-y-2">
                  {kits[lane].items.map((name) => {
                    const v = visualItem(name);
                    const label = itemName(v.slug, name);
                    const body = (
                      <>
                        <span className="relative size-10 shrink-0 overflow-hidden bg-night-800">
                          {v.image && <Image src={v.image} alt="" fill sizes="40px" className="object-cover" />}
                        </span>
                        <span className="text-sm text-chalk-100">{label}</span>
                      </>
                    );
                    return (
                      <li key={name}>
                        {v.slug ? (
                          <Link href={`/items/${v.slug}`} className="flex items-center gap-3 hover:text-gold-300">
                            {body}
                          </Link>
                        ) : (
                          <span className="flex items-center gap-3">{body}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-5 text-sm">
            <Link href="/items" className={LINK}>
              {t("pages.beginner.allItems")}
            </Link>
          </p>
        </>
      ),
    },
    {
      id: "map",
      title: t("pages.beginner.steps.map.title"),
      content: (
        <div className={PROSE}>
          <p>{t("pages.beginner.steps.map.body")}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t("pages.beginner.steps.map.turrets")}</li>
            <li>{t("pages.beginner.steps.map.turtle")}</li>
            <li>{t("pages.beginner.steps.map.lord")}</li>
          </ul>
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/map" className={LINK}>
              {t("pages.beginner.openMap")}
            </Link>
            {objectives && (
              <Link href={`/guides/${objectives.slug}`} className={LINK}>
                {objectives.short}
              </Link>
            )}
            {laning && (
              <Link href={`/guides/${laning.slug}`} className={LINK}>
                {laning.short}
              </Link>
            )}
          </p>
        </div>
      ),
    },
    {
      id: "spells",
      title: t("pages.beginner.steps.spells.title"),
      content: (
        <>
          <div className={PROSE}>
            <p>{t("pages.beginner.steps.spells.body")}</p>
            <p>{t("pages.beginner.steps.spells.jungle")}</p>
            <p className="text-chalk-400">{t("pages.beginner.steps.spells.rule")}</p>
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {LANES.map((lane) => {
              const spellSlug = kits[lane].spell ? keyChoice(kits[lane].spell!) : null;
              const spell = spellSlug ? spellSheets.find((s) => s.slug === spellSlug) : undefined;
              const emblem = emblemPage(kits[lane].emblem);
              return (
                <div key={lane} className="bevel border border-night-800 bg-night-900/60 p-4">
                  <dt className={H3}>{laneName(lane)}</dt>
                  <dd className="mt-2 space-y-1 text-sm text-chalk-300">
                    {spell && (
                      <p>
                        {t("pages.beginner.spellLabel")}{" "}
                        <Link href={`/spells/${spell.slug}`} className={LINK}>
                          {textChoice(t, spell.slug, "name", spell.name)}
                        </Link>
                      </p>
                    )}
                    {emblem && (
                      <p>
                        {t("pages.beginner.emblemLabel")}{" "}
                        <Link href={`/emblems/${emblem.slug}`} className={LINK}>
                          {textChoice(t, emblem.key, "name", emblem.name)}
                        </Link>
                      </p>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Link href="/spells" className={LINK}>
              {t("pages.beginner.allSpells")}
            </Link>
            <Link href="/emblems" className={LINK}>
              {t("pages.beginner.allEmblems")}
            </Link>
          </p>
        </>
      ),
    },
  ];

  const data = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t("pages.beginner.title"),
    description: t("pages.beginner.metaDescription"),
    inLanguage: LOCALE_HTML[locale],
    url: `${site.url}/${locale}${PATH}`,
    about: { "@type": "VideoGame", name: "Mobile Legends: Bang Bang", publisher: "Moonton" },
    step: steps.map((s, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: s.title,
      url: `${site.url}/${locale}${PATH}#step-${s.id}`,
    })),
  };

  const titleOf = (id: BeginnerStep | undefined) => (id ? steps.find((s) => s.id === id)!.title : null);

  return (
    <ExtendMessages messages={messagesPage(locale, ["pages.beginnerUI"])}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
      <div id="beginner-top" className="scroll-mt-24">
        <PageHeader
          title={t("pages.beginner.title")}
          lead={t("pages.beginner.lead")}
          crumbs={[{ name: t("pages.guides.title"), href: "/guides" }, { name: t("pages.beginner.short") }]}
        />
      </div>
      <div className="page-wrap space-y-14 pb-14">
        <BeginnerProgress steps={steps.map(({ id, title }) => ({ id, title }))} />
        {steps.map((s, i) => (
          <section key={s.id} id={`step-${s.id}`} aria-labelledby={`step-${s.id}-title`} className="scroll-mt-24">
            <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">
              {t("pages.beginner.stepOf", { n: i + 1, total: BEGINNER_STEPS.length })}
            </p>
            <h2 id={`step-${s.id}-title`} tabIndex={-1} className={H2}>
              {s.title}
            </h2>
            <div aria-hidden className="eclat mb-5 mt-3 h-[3px] w-24" />
            {s.content}
            <StepDone step={s.id} nextTitle={titleOf(BEGINNER_STEPS[i + 1])} />
          </section>
        ))}
        <p className="text-sm text-chalk-400">
          {t("pages.beginner.after")}{" "}
          <Link href="/guides" className={LINK}>
            {t("pages.guides.title")}
          </Link>
        </p>
      </div>
    </ExtendMessages>
  );
}

