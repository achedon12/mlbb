"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/i18n/provider";
import { Star } from "lucide-react";
import { useAccountPrompt } from "@/components/account-prompt";
import { NotificationBell, useNotificationSync } from "@/components/favourite-notifications";
import { subscribeToFavourites, toggleFavourite, serverFavourites, snapshotFavourites } from "@/lib/favourites";

/**
 * State lives in the browser via `useSyncExternalStore`; the server snapshot is
 * "not a favourite". Every change is passed on to the push subscription, if
 * any.
 */
export function FavouriteButton({ hero: heroes }: { hero: string }) {
  const t = useT();
  const favourites = useSyncExternalStore(subscribeToFavourites, snapshotFavourites, serverFavourites);
  const favourite = favourites.includes(heroes);
  useNotificationSync(favourites);
  const prompt = useAccountPrompt();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (toggleFavourite(heroes)) prompt.offer("favourite");
        }}
        aria-pressed={favourite}
        // Pressed, the star turns gold and the outline with it (`.btn-secondary[aria-pressed]`).
        className="btn btn-secondary btn-sm"
      >
        <Star size={15} aria-hidden fill={favourite ? "currentColor" : "none"} />
        {favourite ? t("favourites.in") : t("favourites.add")}
      </button>
      {favourite && <NotificationBell favourites={favourites} />}
      {prompt.card}
    </>
  );
}
