import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** Nothing is read for anyone but the admin. */
const SESSION_SECRET = "b".repeat(64);
const ADMIN = "555555555555555555";
const PLAYER = "222222222222222222";
const ENV = {
  DATABASE_URL: "postgresql://x:y@127.0.0.1:1/z",
  BOT_API_SECRET: "a".repeat(64),
  BOT_SESSION_SECRET: SESSION_SECRET,
  BOT_INTERNAL_URL: "http://127.0.0.1:1",
  DISCORD_CLIENT_ID: "123456789012345678",
  NEXT_PUBLIC_DISCORD_CLIENT_ID: "123456789012345678",
  DISCORD_CLIENT_SECRET: "c".repeat(32),
  BOT_SUPER_ADMIN_IDS: ADMIN,
};
Object.assign(process.env, ENV);

const jar = vi.hoisted(() => ({ cookies: {} as Record<string, string> }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.cookies[name] ? { name, value: jar.cookies[name] } : undefined) }),
  headers: async () => new Headers(),
}));
const read = vi.hoisted(() => ({ db: vi.fn(() => { throw new Error("no database here"); }) }));
vi.mock("@/lib/db", async (original) => ({ ...(await original<object>()), db: read.db }));

const { SESSION_COOKIE, sealSession } = await import("@/lib/bot/session");
const { AdminShell } = await import("@/components/admin/shell");
const { AdminEntry } = await import("@/components/admin/entry");
const { currentAdmin } = await import("@/lib/admin/access");
const fr = (await import("@/i18n/messages/fr.json")).default;

type Page = { default: (p: never) => Promise<unknown>; generateMetadata: (p: never) => Promise<{ title?: unknown; robots?: unknown }>; dynamic?: string };
const SITE: Record<string, () => Promise<unknown>> = {
  "/account/admin": () => import("@/app/[locale]/account/admin/page"),
  "/account/admin/audience": () => import("@/app/[locale]/account/admin/audience/page"),
  "/account/admin/pages": () => import("@/app/[locale]/account/admin/pages/page"),
  "/account/admin/events": () => import("@/app/[locale]/account/admin/events/page"),
  "/account/admin/api": () => import("@/app/[locale]/account/admin/api/page"),
  "/account/admin/community": () => import("@/app/[locale]/account/admin/community/page"),
  "/account/admin/reports": () => import("@/app/[locale]/account/admin/reports/page"),
  "/account/admin/errors": () => import("@/app/[locale]/account/admin/errors/page"),
};
const BOT: Record<string, () => Promise<unknown>> = {
  "/bot/admin": () => import("@/app/[locale]/bot/admin/page"),
  "/bot/admin/servers": () => import("@/app/[locale]/bot/admin/servers/page"),
  "/bot/admin/servers/[id]": () => import("@/app/[locale]/bot/admin/servers/[id]/page"),
  "/bot/admin/commands": () => import("@/app/[locale]/bot/admin/commands/page"),
  "/bot/admin/announcements": () => import("@/app/[locale]/bot/admin/announcements/page"),
  "/bot/admin/games": () => import("@/app/[locale]/bot/admin/games/page"),
  "/bot/admin/system": () => import("@/app/[locale]/bot/admin/system/page"),
};
const ALL = { ...SITE, ...BOT };

const props = () => ({ params: Promise.resolve({ locale: "fr", id: "100000000000000001" }), searchParams: Promise.resolve({}) }) as never;
const login = (id: string, secret = SESSION_SECRET) => {
  jar.cookies = { [SESSION_COOKIE]: sealSession({ sessionSecret: secret }, { id, name: "Someone", avatar: null }) };
};
const open = async (load: () => Promise<unknown>) => (await load()) as Page;
const NOT_FOUND = { digest: expect.stringContaining("404") };

beforeEach(() => {
  jar.cookies = {};
  read.db.mockClear();
  Object.assign(process.env, ENV);
});

describe("admin pages", () => {
  it("are all tested here", async () => {
    const { globSync } = await import("node:fs");
    const found = ["account", "bot"].flatMap((d) => globSync(`src/app/[[]locale]/${d}/admin/**/page.tsx`));
    expect(found.length).toBe(Object.keys(ALL).length);
    // A loading.tsx above a page would answer 200 before `notFound()` runs.
    expect(globSync("src/app/[[]locale]/{account,account/admin,bot,bot/admin}/{loading,layout}.tsx")).toEqual([]);
    expect(globSync("src/app/[[]locale]/{account,bot}/admin/**/{loading,layout}.tsx")).toEqual([]);
  });

  describe.each(Object.entries(ALL))("%s", (path, load) => {
    const site = path.startsWith("/account");

    it("refuses an ordinary Discord user with a 404, and reads nothing", async () => {
      login(PLAYER);
      const page = await open(load);
      await expect(page.default(props())).rejects.toMatchObject(NOT_FOUND);
      expect(read.db).not.toHaveBeenCalled();
      const metadata = await page.generateMetadata(props());
      expect(metadata.title).toBe(fr.pages.notFound.title);
    });

    it.each([
      ["no login", () => undefined],
      ["a game account alone", () => { jar.cookies = { mlbb_jeu: "some-game-token" }; }],
      ["a session sealed with another secret", () => login(ADMIN, "x".repeat(64))],
      ["an id in clear", () => { jar.cookies = { [SESSION_COOKIE]: ADMIN }; }],
    ])(site ? "is a 404 with %s" : "shows the Discord sign-in, and no figure, with %s", async (_, setup) => {
      setup();
      const page = await open(load);
      if (site) await expect(page.default(props())).rejects.toMatchObject(NOT_FOUND);
      else expect(((await page.default(props())) as ReactElement).type).not.toBe(AdminShell);
      expect(read.db).not.toHaveBeenCalled();
    });

    it("is a 404 for everyone when the bot side is not configured", async () => {
      login(ADMIN);
      process.env.BOT_API_SECRET = "";
      await expect((await open(load)).default(props())).rejects.toMatchObject(NOT_FOUND);
    });

    it("opens to the admin, never indexed nor prerendered", async () => {
      login(ADMIN);
      const page = await open(load);
      expect(page.dynamic).toBe("force-dynamic");
      expect(((await page.default(props())) as ReactElement).type).toBe(AdminShell);
      const metadata = await page.generateMetadata(props());
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(metadata.title).not.toBe(fr.pages.notFound.title);
    });
  });
});

describe("the way in on the account page", () => {
  it("renders nothing for anyone but the admin", async () => {
    expect(await AdminEntry({ locale: "fr" })).toBeNull();
    login(PLAYER);
    expect(await AdminEntry({ locale: "fr" })).toBeNull();
    expect(await currentAdmin()).toBeNull();
    expect(read.db).not.toHaveBeenCalled();
    login(ADMIN);
    expect(await AdminEntry({ locale: "fr" })).not.toBeNull();
  });

  it("keeps the admin's words out of every message sent to browsers", async () => {
    const { messagesPage } = await import("@/i18n/translations");
    const sent = JSON.stringify(messagesPage("fr", ["pages.account", "pages.progress"]));
    for (const word of [fr.pages.admin.title, "/account/admin", "Matomo"]) expect(sent).not.toContain(word);
  });
});
