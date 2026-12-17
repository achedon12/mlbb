import type { T } from "@/i18n/translations";
import { ANNOUNCEMENT_TYPES, BOT_UPDATES, DAILY_CHANNEL_FIELDS } from "./kinds";

/** Name of a kind of post in the admin panel; an unknown one by its own. */
export const postTypeLabel = (t: T, type: string) =>
  type === BOT_UPDATES
    ? t("pages.botAdmin.botUpdates")
    : (ANNOUNCEMENT_TYPES as readonly string[]).includes(type)
      ? t(`pages.botUI.types.${type}`)
      : type;

const GAMES = ["mlbbdle-classic", "mlbbdle-skill", "quiz"];
export const gameLabel = (t: T, game: string) => (GAMES.includes(game) ? t(`pages.botAdmin.games.${game}`) : game);

/** Message key of each daily game's name, by the setting that holds its channel. */
export const DAILY_LABEL: Record<(typeof DAILY_CHANNEL_FIELDS)[number], string> = {
  dailyMlbbdleChannelId: "pages.botAdmin.daily.mlbbdle",
  dailyQuizChannelId: "pages.botAdmin.daily.quiz",
  dailyPickBanChannelId: "pages.botAdmin.daily.pickBan",
  dailyDraftSpyChannelId: "pages.botAdmin.daily.draftSpy",
  dailyExactGoldChannelId: "pages.botAdmin.daily.exactGold",
};
