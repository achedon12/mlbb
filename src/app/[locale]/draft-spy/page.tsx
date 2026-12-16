import type { Metadata } from "next";
import { DailyGamePage, dailyGameMeta } from "@/components/daily-game-page";
import { DraftSpy } from "@/components/draft-spy";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { messagesPage } from "@/i18n/translations";
import { mlbbdleRoster } from "@/lib/mlbbdle-data";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return dailyGameMeta("draft-spy", (await params).locale, ["mobile legends puzzle", "MLBB logic game", "MLBB daily game", "mobile legends draft game"]);
}

export default async function DraftSpyPage({ params }: Params) {
  const { locale } = await params;
  return (
    <DailyGamePage id="draft-spy" locale={locale} rules={4} links={[{ href: "/draft", key: "draft" }]}>
      <ExtendMessages messages={messagesPage(locale, ["pages.dailyGame", "pages.draftSpy", "pages.mlbbdleUI"])}>
        <DraftSpy {...mlbbdleRoster(locale)} />
      </ExtendMessages>
    </DailyGamePage>
  );
}
