import type { Metadata } from "next";
import { DailyGamePage, dailyGameMeta } from "@/components/daily-game-page";
import { ExactGold } from "@/components/exact-gold";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { messagesPage } from "@/i18n/translations";
import { exactGoldItems } from "@/lib/daily-games-data";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return dailyGameMeta("exact-gold", (await params).locale, ["MLBB item prices", "mobile legends item quiz", "MLBB daily game", "MLBB item cost"]);
}

export default async function ExactGoldPage({ params }: Params) {
  const { locale } = await params;
  return (
    <DailyGamePage id="exact-gold" locale={locale} rules={4} links={[{ href: "/items", key: "items" }]}>
      <ExtendMessages messages={messagesPage(locale, ["pages.dailyGame", "pages.exactGold"])}>
        <ExactGold items={exactGoldItems(locale)} />
      </ExtendMessages>
    </DailyGamePage>
  );
}
