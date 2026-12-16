import type { Metadata } from "next";
import { ArcadeCard } from "@/components/arcade-card";
import { ToolHeader } from "@/components/tool-header";
import { SectionTitle } from "@/components/ui";
import { TOOL_GROUPS } from "@/lib/sections";
import type { Locale } from "@/i18n/config";
import { metaPage } from "@/i18n/seo";
import { createT } from "@/i18n/translations";
import { cn } from "@/lib/utils";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.toolsHub.metaTitle"),
    description: t("pages.toolsHub.metaDescription"),
    path: "/tools",
    card: true,
  });
}

/** The marquee of the menu: the draft, then the two games of the day. */
const MARQUEE = "/draft";
const DAILY = ["/mlbbdle", "/quiz"];

/**
 * Tools hub, built as an arcade menu: every tool is a big card with its
 * hero's artwork, its name in the display face and what it does in one
 * line. The draft and the two daily games open the menu; the rest follows by
 * what it is for — the same groups as the header's Tools panel, from
 * `TOOL_GROUPS`, so a tool added there appears here with no other change.
 */
export default async function ToolsPage({ params }: Params) {
  const { locale } = await params;
  const t = createT(locale);
  const all = TOOL_GROUPS.flatMap((g) => g.entries);
  const count = new Set(all.map((e) => e.href)).size;
  const find = (href: string) => all.find((e) => e.href === href);
  const marquee = find(MARQUEE);
  const daily = DAILY.flatMap((h) => find(h) ?? []);
  const featured = new Set([MARQUEE, ...DAILY]);

  return (
    <>
      <ToolHeader
        path="/tools"
        title={t("pages.toolsHub.title")}
        lead={t("pages.toolsHub.lead")}
        meta={[t("pages.toolsHub.nTools", { n: count })]}
      >
        <p className="game-bubble mt-4 max-w-md text-sm max-sm:hidden">{t("pages.toolsHub.hello")}</p>
      </ToolHeader>

      <div className="tool-enter page-wrap space-y-14 py-8 sm:space-y-20 sm:py-12">
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[3fr_2fr]">
          {marquee && (
            <ArcadeCard
              entry={marquee}
              label={t(`nav.${marquee.key}.label`)}
              desc={t(`nav.${marquee.key}.desc`)}
              cta={t("pages.toolsHub.open")}
              size="marquee"
            />
          )}
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-1">
            {daily.map((e) => (
              <ArcadeCard
                key={e.href}
                entry={e}
                label={t(`nav.${e.key}.label`)}
                desc={t(`nav.${e.key}.desc`)}
                cta={t("pages.toolsHub.play")}
                size="game"
              />
            ))}
          </div>
        </div>

        {TOOL_GROUPS.map((group) => {
          const entries = group.entries.filter((e) => !featured.has(e.href));
          if (entries.length === 0) return null;
          const heading = `tools-${group.key}`;
          return (
            <section key={group.key} aria-labelledby={heading} className="min-w-0">
              <SectionTitle id={heading}>{t(`nav.columns.${group.key}`)}</SectionTitle>
              <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
                {entries.map((e, i) => (
                  <li key={e.href} className={cn(entries.length <= 2 && i === 0 && "xl:col-span-2")}>
                    <ArcadeCard
                      entry={e}
                      label={t(`nav.${e.key}.label`)}
                      desc={t(`nav.${e.key}.desc`)}
                      cta={t("pages.toolsHub.open")}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
