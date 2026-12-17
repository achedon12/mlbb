"use client";

import { useEffect, useState } from "react";
import { useT } from "@/i18n/provider";
import { trackEvent } from "@/lib/analytics";
import { botClientId } from "@/lib/bot/public";
import { LINKED_ROLE_JOIN } from "@/lib/linked-roles/paths";
import { readSession, signedIn } from "@/lib/session-client";

/**
 * One Discord consent, then the bot adds the member to the official server with
 * rank and lane roles. Signed-in members only, and only with the bot deployed.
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
