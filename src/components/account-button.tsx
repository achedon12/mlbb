"use client";

import { useEffect, useState } from "react";
import { LogIn, UserRound } from "lucide-react";
import Link from "@/components/link";
import { LoginLink } from "@/components/login-link";
import { useT } from "@/i18n/provider";
import { readSession, type Session } from "@/lib/session-client";

/**
 * Header account access. Space is reserved from the first render so nothing
 * shifts once the session is known.
 */
export function AccountButton() {
  const t = useT();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let cancelled = false;
    void readSession().then((d) => !cancelled && setSession(d));
    return () => {
      cancelled = true;
    };
  }, []);

  // Icon only below `sm`: the label does not fit next to the menu under 375 px.
  // Fixed width from `sm` so the header never moves.
  if (!session) return <span aria-hidden className="block size-11 shrink-0 sm:h-9 sm:w-32" />;

  return session.connected || session.discord ? (
    <Link
      href="/account"
      className="btn btn-secondary btn-sm size-11 shrink-0 px-2 normal-case sm:h-9 sm:w-32 sm:px-3"
    >
      <UserRound size={18} aria-hidden className="sm:hidden" />
      <span className="min-w-0 truncate max-sm:sr-only">
        {session.pseudo || session.discord || t("account.myAccount")}
      </span>
    </Link>
  ) : (
    <LoginLink
      className="btn btn-primary btn-sm size-11 shrink-0 px-2 sm:h-9 sm:w-32 sm:px-3"
    >
      <LogIn size={18} aria-hidden className="sm:hidden" />
      <span className="min-w-0 truncate max-sm:sr-only">{t("account.signIn")}</span>
    </LoginLink>
  );
}
