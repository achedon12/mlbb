import { Bot, ChevronRight, Globe, ShieldCheck } from "lucide-react";
import Link from "@/components/link";
import type { Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";
import { currentAdmin } from "@/lib/admin/access";
import { adminFormat } from "@/lib/admin/format";
import { moderationFigures } from "@/lib/admin/site-stats";
import { botClientId } from "@/lib/bot/public";

/**
 * The admin panels' way in, on an admin's own account page. Rendered on the
 * server, and nothing at all for anyone else: no element, no text.
 */
export async function AdminEntry({ locale }: { locale: Locale }) {
  if (!(await currentAdmin())) return null;
  const t = createT(locale);
  const queue = await moderationFigures().catch(() => null);
  const open = queue && queue.reports + queue.dataReports;
  const links = [
    { href: "/account/admin", icon: Globe, label: t("pages.admin.panels.site"), text: t("pages.admin.entry.site") },
    ...(botClientId() ? [{ href: "/bot/admin", icon: Bot, label: t("pages.admin.panels.bot"), text: t("pages.admin.entry.bot") }] : []),
    {
      href: "/community/moderation",
      icon: ShieldCheck,
      label: t("pages.admin.moderation"),
      text: open ? t("pages.admin.entry.open", { count: adminFormat(locale).number(open) }) : t("pages.admin.entry.moderation"),
    },
  ];
  return (
    <section aria-labelledby="account-admin" className="page-wrap pt-8">
      <h2 id="account-admin" className="font-heading text-xl font-bold text-chalk-100">
        {t("pages.admin.title")}
      </h2>
      <ul className="mt-3 grid gap-2 sm:gap-3 md:grid-cols-3">
        {links.map(({ href, icon: Icon, label, text }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="bevel-sm group flex h-full min-h-16 items-center gap-3.5 border border-night-700/70 bg-night-850/70 px-4 py-3 transition-colors hover:border-gold-500/60"
            >
              <Icon aria-hidden className="size-6 shrink-0 text-gold-400" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-chalk-100">{label}</span>
                <span className="block text-sm text-chalk-400">{text}</span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-chalk-500 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
