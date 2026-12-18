import type { Metadata } from "next";
import Link from "@/components/link";
import { inlineProse } from "@/components/prose";
import { StageHeader } from "@/components/stage";
import type { Locale } from "@/i18n/config";
import { metaPage, notFoundMetadata } from "@/i18n/seo";
import { createT } from "@/i18n/translations";
import { botClientId } from "@/lib/bot/public";
import { legal } from "@/lib/site";
import { NotFoundPage } from "@/components/not-found-page";

type Params = { params: Promise<{ locale: Locale }> };

/** One paragraph per community feature: what it stores, why, and for how long. */
const COMMUNITY = [
  "lfg",
  "tickets",
  "onboarding",
  "levels",
  "streakReminders",
  "predictions",
  "tierVote",
  "weeklyChallenge",
  "weeklyChampions",
  "weeklyRecap",
  "linkedRoles",
] as const;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!botClientId()) return notFoundMetadata(locale);
  const t = createT(locale);
  return metaPage(locale, {
    title: t("pages.botPrivacy.title"),
    description: t("pages.botPrivacy.metaDescription"),
    path: "/bot/privacy",
  });
}

export default async function BotPrivacyPage({ params }: Params) {
  const { locale } = await params;
  if (!botClientId()) return <NotFoundPage />;
  const t = createT(locale);
  const vars = { contact: legal.contact };
  const p = (key: string) => inlineProse(t(`pages.botPrivacy.${key}`), vars, key);

  return (
    <>
      <StageHeader compact dex="reflexion"
        title={t("pages.botPrivacy.title")}
        lead={t("pages.botPrivacy.lead")}
        crumbs={[{ name: t("pages.bot.breadcrumb"), href: "/bot" }, { name: t("pages.bot.privacy") }]}
      />
      <div className="prose-mlbb mx-auto max-w-3xl px-4 py-14">
        <h2>{t("pages.botPrivacy.storedTitle")}</h2>
        <ul>
          <li>{p("storedServer")}</li>
          <li>{p("storedResults")}</li>
          <li>{p("storedCommands")}</li>
          <li>{p("storedVotes")}</li>
          <li>{p("storedProfile")}</li>
        </ul>
        <h2>{t("pages.botPrivacy.notStoredTitle")}</h2>
        <p>{p("notStored")}</p>
        <p>{p("autoRoles")}</p>
        <p>{p("roleMenus")}</p>
        <p>{p("tempVoice")}</p>
        <h2>{t("pages.botPrivacy.communityTitle")}</h2>
        {COMMUNITY.map((key) => (
          <p key={key}>{p(key)}</p>
        ))}
        <h2>{t("pages.botPrivacy.cookieTitle")}</h2>
        <p>{p("cookie")}</p>
        <h2>{t("pages.botPrivacy.retentionTitle")}</h2>
        <p>{p("retention")}</p>
        <p>{p("pseudonymous")}</p>
        <h2>{t("pages.botPrivacy.rightsTitle")}</h2>
        <p>{p("rights")}</p>
        <p>
          <Link href="/privacy">{t("pages.botPrivacy.sitePrivacy")}</Link> · <Link href="/bot/terms">{t("pages.bot.terms")}</Link>
        </p>
      </div>
    </>
  );
}
