import type { BotLocale } from "./kinds";

/**
 * What's new in the bot, newest first. Each entry is posted once, by
 * itself, in every server's default channel (see `announcements.ts`): only
 * the newest, within 30 days of its date, and never again for the same
 * version.
 *
 * Adding one: bump `version` in bot/package.json (a test keeps the two
 * equal) and write one to six short lines per language, about what people
 * can now do. A release without anything new for them needs no entry.
 */
export interface BotUpdate {
  /** The bot's version, from bot/package.json. */
  version: string;
  /** YYYY-MM-DD. */
  date: string;
  /** The page the message opens, without the language. */
  url: string;
  items: Record<BotLocale, string[]>;
}

export const BOT_UPDATE_NOTES: BotUpdate[] = [
  {
    version: "1.1.0",
    date: "2026-12-16",
    url: "/games",
    items: {
      en: [
        "**Pick & Ban**: a new daily grid, nine heroes to find, five bans",
        "**Draft Spy**: find the enemy team from the clues",
        "**Exact Gold**: three items that cost exactly the day's gold",
        "The bot can post each game every day, in the channel you choose",
      ],
      fr: [
        "**Pick & Ban** : une nouvelle grille par jour, neuf héros à trouver, cinq bannis",
        "**L'espion** : retrouve l'équipe adverse grâce aux indices",
        "**Bourse pleine** : trois objets qui coûtent exactement l'or du jour",
        "Le bot peut publier chaque jeu tous les jours, dans le salon de ton choix",
      ],
      it: [
        "**Pick & Ban**: una nuova griglia al giorno, nove eroi da trovare, cinque bannati",
        "**Draft Spy**: scopri la squadra avversaria dagli indizi",
        "**Exact Gold**: tre oggetti che costano esattamente l'oro del giorno",
        "Il bot può pubblicare ogni gioco tutti i giorni, nel canale che scegli",
      ],
      es: [
        "**Pick & Ban**: una cuadrícula nueva cada día, nueve héroes por encontrar, cinco baneados",
        "**Draft Spy**: descubre el equipo rival con las pistas",
        "**Exact Gold**: tres objetos que cuestan justo el oro del día",
        "El bot puede publicar cada juego todos los días, en el canal que elijas",
      ],
      id: [
        "**Pick & Ban**: grid baru setiap hari, sembilan hero untuk ditemukan, lima ban",
        "**Draft Spy**: temukan tim lawan dari petunjuknya",
        "**Exact Gold**: tiga item yang harganya pas dengan gold hari ini",
        "Bot bisa memposting setiap game setiap hari, di channel pilihanmu",
      ],
    },
  },
];
