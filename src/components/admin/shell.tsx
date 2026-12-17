import {
  Activity,
  Bot,
  CalendarCheck,
  FileText,
  Globe,
  LayoutDashboard,
  Megaphone,
  MousePointerClick,
  Server,
  ServerCog,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Users,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NavStrip } from "@/components/admin/nav-strip";
import { LoginPanel, UserBar } from "@/components/bot/dashboard-parts";
import { classesChip } from "@/components/chip";
import Link from "@/components/link";
import { PageHeader } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { notFoundMetadata } from "@/i18n/seo";
import { createT, type T } from "@/i18n/translations";
import { adminGate, currentAdmin } from "@/lib/admin/access";
import { botClientId } from "@/lib/bot/public";
import type { DiscordSession } from "@/lib/bot/session";
import { cn } from "@/lib/utils";

/**
 * The frame both admin panels share: the sections of the site's and the
 * bot's, down the side on a wide screen, as a row of chips under the header
 * on a phone, the moderation queue beside them.
 *
 * The frame grants nothing: each page checks the admin itself, before it
 * renders (`requireAdmin`, `botAdmin`). `data-untracked` keeps these pages
 * out of the audience figures they show.
 */

type Item = { key: string; href: string; icon: LucideIcon };
const NAV = {
  site: [
    { key: "overview", href: "/account/admin", icon: LayoutDashboard },
    { key: "audience", href: "/account/admin/audience", icon: Globe },
    { key: "pages", href: "/account/admin/pages", icon: FileText },
    { key: "events", href: "/account/admin/events", icon: MousePointerClick },
    { key: "api", href: "/account/admin/api", icon: Webhook },
    { key: "community", href: "/account/admin/community", icon: Users },
  ],
  bot: [
    { key: "overview", href: "/bot/admin", icon: Activity },
    { key: "servers", href: "/bot/admin/servers", icon: Server },
    { key: "commands", href: "/bot/admin/commands", icon: Terminal },
    { key: "announcements", href: "/bot/admin/announcements", icon: Megaphone },
    { key: "games", href: "/bot/admin/games", icon: CalendarCheck },
    { key: "system", href: "/bot/admin/system", icon: ServerCog },
  ],
} as const satisfies Record<string, readonly Item[]>;

export type AdminPanel = keyof typeof NAV;
export type AdminSection<P extends AdminPanel = AdminPanel> = (typeof NAV)[P][number]["key"];
const PANELS: { key: AdminPanel; icon: LucideIcon }[] = [
  { key: "site", icon: Globe },
  { key: "bot", icon: Bot },
];
const MODERATION = "/community/moderation";
const MY_SERVERS = "/bot/dashboard";
/** The bot's pages also need the application id (without it, the bot side is hidden). */
const panels = () => PANELS.filter((p) => p.key === "site" || botClientId());

/** Keeps the period when moving between sections. */
const withWindow = (href: string, window?: string) => (window ? `${href}?window=${window}` : href);

export function AdminShell<P extends AdminPanel>({
  t,
  locale,
  user,
  panel,
  section,
  title,
  lead,
  window,
  toolbar,
  back,
  children,
}: {
  t: T;
  locale: Locale;
  user: DiscordSession;
  panel: P;
  section: AdminSection<P>;
  /** By default, the section's name. */
  title?: string;
  lead?: string;
  window?: string;
  /** The period, the filters: one row above what they act on. */
  toolbar?: React.ReactNode;
  back?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const name = (p: AdminPanel, key: string) => t(`pages.admin.nav.${p}.${key}`);
  const currentOf = (p: AdminPanel, key: string) => (p === panel && key === section ? "page" : undefined);
  return (
    <div data-untracked="" className="admin-panel">
      <div className="page-wrap grid auto-cols-fr grid-flow-col gap-2 pt-4 lg:hidden">
        {panels().map(({ key, icon: Icon }) => (
          <Link
            key={key}
            href={NAV[key][0].href}
            prefetch={false}
            aria-current={key === panel ? "true" : undefined}
            className={cn(
              "bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border px-1.5 text-center text-sm font-semibold",
              key === panel ? "border-gold-500/70 bg-gold-500/15 text-gold-400" : "border-night-700 text-chalk-300",
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0 max-sm:hidden" />
            {t(`pages.admin.panels.${key}`)}
          </Link>
        ))}
        <Link
          href={MODERATION}
          prefetch={false}
          className="bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border border-night-700 px-1.5 text-center text-sm font-semibold text-chalk-300"
        >
          <ShieldCheck aria-hidden className="size-4 shrink-0 max-sm:hidden" />
          {t("pages.admin.moderation")}
        </Link>
        {botClientId() ? (
          <Link
            href={MY_SERVERS}
            prefetch={false}
            className="bevel-sm inline-flex min-h-11 items-center justify-center gap-2 border border-night-700 px-1.5 text-center text-sm font-semibold text-chalk-300"
          >
            <SlidersHorizontal aria-hidden className="size-4 shrink-0 max-sm:hidden" />
            {t("pages.admin.myServers")}
          </Link>
        ) : null}
      </div>
      <nav aria-label={t(`pages.admin.panels.${panel}`)} className="sticky top-16 z-30 mt-3 border-b border-night-800 bg-night-950/95 backdrop-blur lg:hidden">
        <NavStrip className="page-wrap relative flex gap-2 overflow-x-auto py-2.5 [scrollbar-width:none]">
          {NAV[panel].map(({ key, href }) => (
            <Link
              key={key}
              href={withWindow(href, window)}
              prefetch={false}
              aria-current={currentOf(panel, key)}
              className={cn(classesChip(key === section), "shrink-0 whitespace-nowrap font-heading font-bold")}
            >
              {name(panel, key)}
            </Link>
          ))}
        </NavStrip>
      </nav>

      <div className="page-wrap gap-8 pb-16 pt-6 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:pt-8">
        <aside className="max-lg:hidden">
          <nav aria-label={t("pages.admin.title")} className="sticky top-24 space-y-6">
            {panels().map(({ key: p, icon: PanelIcon }) => (
              <div key={p}>
                <p id={`admin-nav-${p}`} className="flex items-center gap-2 px-3 text-sm font-semibold text-chalk-400">
                  <PanelIcon aria-hidden className="size-4" />
                  {t(`pages.admin.panels.${p}`)}
                </p>
                <ul aria-labelledby={`admin-nav-${p}`} className="mt-2 space-y-0.5">
                  {NAV[p].map(({ key, href, icon: Icon }) => {
                    const current = currentOf(p, key);
                    return (
                      <li key={key}>
                        <Link
                          href={withWindow(href, p === panel ? window : undefined)}
                          prefetch={false}
                          aria-current={current}
                          className={cn(
                            "bevel-sm flex min-h-10 items-center gap-3 px-3 text-sm font-medium transition-colors",
                            current ? "bg-gold-400 text-night-950" : "text-chalk-300 hover:bg-night-800 hover:text-chalk-100",
                          )}
                        >
                          <Icon aria-hidden className="size-4 shrink-0" />
                          {name(p, key)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            <Link
              href={MODERATION}
              prefetch={false}
              className="bevel-sm flex min-h-10 items-center gap-3 border-t border-night-800 px-3 pt-2 text-sm font-medium text-chalk-300 transition-colors hover:text-gold-400"
            >
              <ShieldCheck aria-hidden className="size-4 shrink-0" />
              {t("pages.admin.moderation")}
            </Link>
            {botClientId() ? (
              <Link
                href={MY_SERVERS}
                prefetch={false}
                className="bevel-sm flex min-h-10 items-center gap-3 px-3 pt-2 text-sm font-medium text-chalk-300 transition-colors hover:text-gold-400"
              >
                <SlidersHorizontal aria-hidden className="size-4 shrink-0" />
                {t("pages.admin.myServers")}
              </Link>
            ) : null}
          </nav>
        </aside>

        <div className="min-w-0">
          <header className="mb-6">
            <div className="[&>div]:flex-nowrap [&_button]:whitespace-nowrap [&_p>span]:whitespace-normal">
              <UserBar t={t} locale={locale} user={user} />
            </div>
            {back && (
              <Link href={back.href} prefetch={false} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-gold-400 hover:text-gold-300">
                <span aria-hidden className="mr-1.5">←</span>
                {back.label}
              </Link>
            )}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div className="min-w-0">
                <h1 className="display-caps break-words text-[2.5rem] text-chalk-100 sm:text-[3.25rem]">{title ?? name(panel, section)}</h1>
                {lead && <p className="mt-2 max-w-prose text-sm leading-relaxed text-chalk-400">{lead}</p>}
              </div>
              {toolbar}
            </div>
          </header>
          <div className="space-y-10">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** The bot panel's gate: the admin, or the Discord sign-in to show a visitor with no login. Anyone else: 404. */
export async function botAdmin(locale: Locale, loginFailed: boolean) {
  const gate = await adminGate();
  if (gate.state === "refused" || !botClientId()) notFound();
  if (gate.state === "admin") return gate;
  const t = createT(locale);
  const login = (
    <>
      <PageHeader title={t("pages.botAdmin.title")} lead={t("pages.botAdmin.lead")} crumbs={[{ name: t("pages.bot.breadcrumb"), href: "/bot" }, { name: t("pages.botAdmin.title") }]} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <LoginPanel t={t} locale={locale} next="admin" failed={loginFailed} />
      </div>
    </>
  );
  return { state: "signedOut" as const, login };
}

/** Never indexed. The title is the admin's to read: to anyone refused, the metadata of a missing page. */
export async function siteAdminMetadata(locale: Locale, section: AdminSection<"site">): Promise<Metadata> {
  if (!(await currentAdmin())) return notFoundMetadata(locale);
  const t = createT(locale);
  return { title: `${t(`pages.admin.nav.site.${section}`)} — ${t("pages.admin.title")}`, robots: { index: false, follow: false } };
}

export async function botAdminMetadata(locale: Locale, section: AdminSection<"bot">): Promise<Metadata> {
  const { state } = await adminGate();
  if (state === "refused") return notFoundMetadata(locale);
  const t = createT(locale);
  const title = t("pages.botAdmin.title");
  return { title: state === "admin" && section !== "overview" ? `${t(`pages.admin.nav.bot.${section}`)} — ${title}` : title, robots: { index: false, follow: false } };
}
