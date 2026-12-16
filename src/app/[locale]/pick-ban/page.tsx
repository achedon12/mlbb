import type { Metadata } from "next";
import { DailyGamePage, dailyGameMeta } from "@/components/daily-game-page";
import { PickBan } from "@/components/pick-ban";
import type { Locale } from "@/i18n/config";
import { ExtendMessages } from "@/i18n/provider";
import { messagesPage } from "@/i18n/translations";
import { mlbbdleRoster } from "@/lib/mlbbdle-data";

type Params = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return dailyGameMeta("pick-ban", (await params).locale, ["mobile legends grid game", "MLBB daily game", "MLBB hero grid", "mobile legends quiz"]);
}

export default async function PickBanPage({ params }: Params) {
  const { locale } = await params;
  return (
    <DailyGamePage id="pick-ban" locale={locale} rules={4} links={[{ href: "/heroes", key: "heroes" }]}>
      <ExtendMessages messages={messagesPage(locale, ["pages.dailyGame", "pages.pickBan", "pages.mlbbdleUI"])}>
        <PickBan {...mlbbdleRoster(locale)} />
      </ExtendMessages>
    </DailyGamePage>
  );
}
