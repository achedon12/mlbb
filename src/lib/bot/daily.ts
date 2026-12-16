import { LOCALE_INTL, type Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { gameNumber, type DraftSpyPuzzle, type ExactGoldPuzzle, type PickBanPuzzle } from "@/lib/daily-games";
import { dailyPuzzle, exactGoldItems } from "@/lib/daily-games-data";
import { EPOCH } from "@/lib/mlbbdle";
import { mlbbdlePuzzle, mlbbdleRoster } from "@/lib/mlbbdle-data";
import { dayUtc, isValidDay, shiftDay } from "@/lib/quiz";
import { challengeOfDay, rosterQuiz } from "@/lib/quiz-data";

/**
 * Daily games for the bot: the same functions as the site's own
 * `/mlbbdle/day/*.json` and `/quiz/day/*.json`, so a server plays exactly
 * the hero and the rounds of the site on that UTC day, in every language.
 *
 * The bot also gets the rosters it needs to check guesses (MLBBdle compares
 * traits) and to offer answers (quiz buttons): image paths stay
 * site-relative, the bot prefixes the public address.
 */

/** Same range as the site: from the first day, up to tomorrow (a fast clock). */
export function dailyDayAllowed(day: string, now = new Date()): boolean {
  return isValidDay(day) && day >= EPOCH && day <= shiftDay(dayUtc(now), 1);
}

/**
 * What the day's Pick & Ban, Draft Spy and Exact Gold are about, for their
 * posts: the question, never an answer. These games are played on the site.
 * Null before their first day.
 */
export function gameTeasers(locale: Locale, day: string) {
  const pickBan = dailyPuzzle("pick-ban", day) as PickBanPuzzle | null;
  const spy = dailyPuzzle("draft-spy", day) as DraftSpyPuzzle | null;
  const gold = dailyPuzzle("exact-gold", day) as ExactGoldPuzzle | null;
  if (!pickBan || !spy || !gold) return null;
  const t = createT(locale);
  const { heroes, labels } = mlbbdleRoster(locale);
  const names = new Map(heroes.map((h) => [h.slug, h.name]));
  const name = (slug: string) => names.get(slug) ?? slug;
  const criterion = (c: string) => {
    const [field, year] = c.split(".");
    return field === "since" || field === "until" ? t(`pages.pickBan.${field}`, { year }) : (labels[c] ?? year);
  };
  const items = exactGoldItems(locale);
  return {
    number: gameNumber(day),
    "pick-ban": [
      `**${pickBan.lanes.map((l) => t(`lanes.${l}`)).join(" · ")}**`,
      `× **${pickBan.criteria.map(criterion).join(" · ")}**`,
      `🚫 ${pickBan.bans.map(name).join(", ")}`,
    ].join("\n"),
    "draft-spy": spy.lanes.map((l, i) => `**${t(`lanes.${l}`)}** · ${spy.suspects[i].map(name).join(" / ")}`).join("\n"),
    "exact-gold": [
      `🪙 **${new Intl.NumberFormat(LOCALE_INTL[locale]).format(gold.budget)}**`,
      gold.items.map((o) => items[o.slug]?.name ?? o.slug).join(" · "),
    ].join("\n"),
  };
}

export function dailyPayload(locale: Locale, day: string) {
  const puzzle = mlbbdlePuzzle(locale, day);
  if (!puzzle) return null;
  const { heroes, labels } = mlbbdleRoster(locale);
  const quiz = challengeOfDay(locale, day);
  const roster = rosterQuiz(locale);
  return {
    day,
    number: puzzle.number,
    mlbbdle: {
      classic: puzzle.classic,
      skill: puzzle.skill,
      yesterday: puzzle.yesterday,
      roster: heroes,
      labels,
    },
    games: gameTeasers(locale, day),
    quiz,
    quizRoster: {
      heroes: roster.heroes.map((h) => ({ slug: h.slug, nom: h.nom })),
      items: roster.items.map((i) => ({ slug: i.slug, nom: i.nom })),
    },
  };
}
