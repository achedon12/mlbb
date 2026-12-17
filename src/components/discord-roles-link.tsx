"use client";

import { useEffect, useState } from "react";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { botClientId } from "@/lib/bot/public";
import { LINKED_ROLE_JOIN } from "@/lib/linked-roles/paths";
import { readSession, signedIn } from "@/lib/session-client";

/**
 * "Join with my roles": one Discord consent, then the bot adds the member to
 * the official server and their rank and lane become roles there. Signed-in
 * members only (`known` when the page already knows it), and only with the
 * bot deployed. A click is filed as "Roles connect" in the "Discord"
 * category, named after where the link sits.
 */
export function DiscordRolesLink({ placement, known = false, className }: { placement: string; known?: boolean; className?: string }) {
  const t = useT();
  const [show, setShow] = useState(known);

  useEffect(() => {
    if (known) return;
    let live = true;
    void readSession().then((s) => {
      if (live && signedIn(s)) setShow(true);
    });
    return () => {
      live = false;
    };
  }, [known]);

  if (!show || !botClientId()) return null;
  return (
    <a href={LINKED_ROLE_JOIN} title={t("discordRoles.hint")} onClick={() => trackEvent("Discord", "Roles connect", placement)} className={className}>
      {t("discordRoles.join")}
    </a>
  );
}
