"use client";

import { useEffect } from "react";
import { readSession, signedIn } from "@/lib/session-client";

/**
 * Syncs progress with the account: one read on load, a save after each change.
 * Signed out, it makes no sync request; the sync code loads after the page.
 */
export function AccountSync() {
  useEffect(() => {
    let stop: (() => void) | null = null;
    let live = true;
    readSession()
      .then(async (session) => ({
        session,
        m: await import("@/lib/account-sync-client"),
      }))
      .then(
        ({ session, m }) => {
          if (!live) return;
          if (signedIn(session)) stop = m.startAccountSync();
          else m.markSignedOut();
        },
        () => {
          /* offline, or a new deployment: the next page tries again */
        },
      );
    return () => {
      live = false;
      stop?.();
    };
  }, []);
  return null;
}
