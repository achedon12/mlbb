import type { Locale } from "@/i18n/config";
import type { EntrySearch } from "@/lib/search";

/** One static index per language, fetched when the search button is aimed at or the dialog opens. */
const INDEX = new Map<Locale, Promise<EntrySearch[]>>();
const LOADED = new Map<Locale, EntrySearch[]>();

export function loadIndex(locale: Locale): Promise<EntrySearch[]> {
  let promise = INDEX.get(locale);
  if (!promise) {
    promise = fetch(`/${locale}/search.json`)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((entries: EntrySearch[]) => {
        LOADED.set(locale, entries);
        return entries;
      });
    INDEX.set(locale, promise);
  }
  return promise;
}

/** The index if already here: a dialog opened again shows it without a loading frame. */
export function loadedIndex(locale: Locale): EntrySearch[] | null {
  return LOADED.get(locale) ?? null;
}
