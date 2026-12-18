import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** The offline cache never keeps a signed-in page. `public/sw.js` runs in a sandbox with a fake Cache Storage. */
const ORIGIN = "https://mlbbdex.com";
const SOURCE = readFileSync("public/sw.js", "utf8");

type Handler = (event: unknown) => void;
type Sandbox = {
  cacheable: (url: URL, response: Response) => boolean;
  forgetPrivate: (signingOut: boolean) => Promise<void>;
};

let handlers: Record<string, Handler>;
let stores: Map<string, Map<string, Response>>;
let network: (url: string) => Response;
let sandbox: Sandbox;

function fakeCache(name: string) {
  const entries = stores.get(name) ?? new Map<string, Response>();
  stores.set(name, entries);
  const key = (r: string | Request) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;
  return {
    match: async (r: string | Request) => entries.get(key(r))?.clone(),
    put: async (r: string | Request, response: Response) => void entries.set(key(r), response),
    add: async (r: string) => void entries.set(key(r), network(key(r))),
    delete: async (r: string | Request) => entries.delete(key(r)),
    keys: async () => [...entries.keys()].map((u) => new Request(u)),
  };
}

function page(cacheControl = "s-maxage=3600", body = "<html></html>", date = new Date().toUTCString()) {
  return new Response(body, { status: 200, headers: { "Cache-Control": cacheControl, Date: date } });
}

/** Dispatches an event; resolves once every `respondWith` and `waitUntil` promise has. */
async function dispatch(type: string, data: Record<string, unknown>) {
  const pending: Promise<unknown>[] = [];
  let answer: Promise<Response> | undefined;
  handlers[type]({
    ...data,
    respondWith: (p: Promise<Response>) => {
      answer = p;
      pending.push(p);
    },
    waitUntil: (p: Promise<unknown>) => pending.push(p),
  });
  await Promise.all(pending);
  // `waitUntil` calls made while answering.
  await new Promise((r) => setTimeout(r, 0));
  await Promise.all(pending);
  return answer;
}

const navigate = (path: string, method = "GET") =>
  dispatch("fetch", {
    // A navigation request: `mode` cannot be set on a constructed Request.
    request: { url: `${ORIGIN}${path}`, method, mode: "navigate", headers: new Headers(), referrer: "" },
  });

const pages = (name = "pages-v2") => [...(stores.get(name)?.keys() ?? [])].map((u) => new URL(u).pathname);

const offline = () => {
  network = () => {
    throw new TypeError("offline");
  };
};

beforeEach(() => {
  handlers = {};
  stores = new Map();
  network = () => page();
  const context = {
    self: {
      location: { href: `${ORIGIN}/sw.js`, origin: ORIGIN },
      addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
      skipWaiting: async () => {},
      clients: { claim: async () => {}, matchAll: async () => [] },
      navigator: { language: "fr" },
      registration: {},
    },
    caches: {
      open: async (name: string) => fakeCache(name),
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
    },
    fetch: async (r: Request | string) => network(typeof r === "string" ? r : r.url),
    // Looked up at call time, so fake timers apply.
    setTimeout: (run: () => void, ms: number, ...rest: unknown[]) => setTimeout(run, ms, ...rest),
    URL,
    Request,
    Response,
    Promise,
    console,
  };
  runInNewContext(`${SOURCE}\nthis.cacheable = cacheable; this.forgetPrivate = forgetPrivate;`, context);
  sandbox = context as unknown as Sandbox;
});

describe("cacheable", () => {
  const url = (p: string) => new URL(p, ORIGIN);

  it("keeps an ordinary page", () => {
    expect(sandbox.cacheable(url("/fr/heroes/layla"), page())).toBe(true);
  });

  it("never keeps a signed-in page, with or without the locale", () => {
    for (const p of ["/fr/account", "/en/account/profile", "/login", "/fr/login", "/fr/bot/dashboard", "/ru/bot/dashboard/123", "/fr/bot/admin"]) {
      expect(sandbox.cacheable(url(p), page()), p).toBe(false);
    }
    expect(sandbox.cacheable(url("/fr/bot"), page())).toBe(true);
    expect(sandbox.cacheable(url("/fr/accounts-guide"), page())).toBe(true);
  });

  it("never keeps a response marked private or no-store", () => {
    expect(sandbox.cacheable(url("/fr/community"), page("private, no-cache, no-store, max-age=0, must-revalidate"))).toBe(false);
    expect(sandbox.cacheable(url("/fr/builds"), page("no-store"))).toBe(false);
    expect(sandbox.cacheable(url("/fr/heroes"), page("Private"))).toBe(false);
  });

  it("never keeps a failure", () => {
    expect(sandbox.cacheable(url("/fr/heroes"), new Response("", { status: 500 }))).toBe(false);
  });
});

describe("fetch", () => {
  it("stores an ordinary page", async () => {
    await navigate("/fr/heroes");
    expect(pages()).toContain("/fr/heroes");
  });

  it("serves a signed-in page from the network only", async () => {
    const answer = await navigate("/fr/account");
    expect(answer).toBeDefined();
    expect(pages()).not.toContain("/fr/account");
  });

  it("does not store a page rendered for a session", async () => {
    network = () => page("private, no-cache, no-store, max-age=0, must-revalidate");
    await navigate("/fr/community");
    expect(pages()).not.toContain("/fr/community");
  });

  it("shows the offline page, not a stale copy, for a signed-in page offline", async () => {
    await dispatch("install", {});
    stores.get("pages-v2")!.set(`${ORIGIN}/fr/account`, new Response("old account"));
    network = () => {
      throw new TypeError("offline");
    };
    const answer = await navigate("/fr/account");
    expect(await answer!.text()).toBe("<html></html>"); // the cached /fr/offline
  });
});

describe("signing out", () => {
  beforeEach(() => {
    const entries = new Map<string, Response>();
    for (const p of ["/fr/heroes", "/fr/account", "/fr/community", "/fr/community/general/42", "/fr/builds"]) {
      entries.set(`${ORIGIN}${p}`, page());
    }
    stores.set("pages-v2", entries);
  });

  it("drops the signed-in areas when the page says so", async () => {
    await dispatch("message", { data: { type: "forget-private" } });
    expect(pages()).toEqual(["/fr/heroes"]);
  });

  it("drops them when the Discord sign-out goes by, and lets it through", async () => {
    const answer = await navigate("/api/discord/logout", "POST");
    expect(answer).toBeUndefined();
    expect(pages()).toEqual(["/fr/heroes"]);
  });

  it("an updated worker removes what an older one stored against the rules", async () => {
    stores.get("pages-v2")!.set(`${ORIGIN}/fr/builds`, page("private, no-store"));
    await dispatch("activate", {});
    expect(pages()).toEqual(["/fr/heroes", "/fr/community", "/fr/community/general/42"]);
  });
});

describe("hero pages", () => {
  it("installs only the offline page of the browser's language", async () => {
    await dispatch("install", {});
    expect(pages()).toEqual(["/fr/offline"]);
  });

  it("keeps a hero page in its own cache, and serves it offline", async () => {
    network = () => page("s-maxage=3600", "layla");
    await navigate("/fr/heroes/layla");
    expect(pages("heros-v2")).toEqual(["/fr/heroes/layla"]);
    expect(pages()).toEqual([]);
    offline();
    expect(await (await navigate("/fr/heroes/layla"))!.text()).toBe("layla");
    // An in-app link without the locale finds it too.
    expect(await (await navigate("/heroes/layla"))!.text()).toBe("layla");
  });

  it("leaves the catalogue and the sub-pages in the ordinary cache", async () => {
    for (const p of ["/fr/heroes", "/fr/heroes/page/2", "/fr/heroes/role/tank", "/fr/heroes/free-rotation", "/fr/heroes/layla/skins"]) {
      await navigate(p);
    }
    expect(pages("heros-v2")).toEqual([]);
    expect(pages()).toHaveLength(5);
  });

  it("bounds the hero cache, oldest first", async () => {
    for (let i = 0; i < 85; i += 1) await navigate(`/fr/heroes/hero-${i}`);
    const kept = pages("heros-v2");
    expect(kept).toHaveLength(80);
    expect(kept[0]).toBe("/fr/heroes/hero-5");
  });

  it("stores a hero page opened through an in-app link, once", async () => {
    let calls = 0;
    network = () => {
      calls += 1;
      return page();
    };
    await dispatch("message", { data: { type: "keep", url: "/fr/heroes/layla" } });
    await dispatch("message", { data: { type: "keep", url: "/fr/heroes/layla" } });
    expect(pages("heros-v2")).toEqual(["/fr/heroes/layla"]);
    expect(calls).toBe(1);
  });

  it("refetches a kept copy that is no longer recent", async () => {
    stores.set("heros-v2", new Map([[`${ORIGIN}/fr/heroes/layla`, page("s-maxage=3600", "old", new Date(Date.now() - 48 * 3600e3).toUTCString())]]));
    network = () => page("s-maxage=3600", "new");
    await dispatch("message", { data: { type: "keep", url: "/fr/heroes/layla" } });
    expect(await stores.get("heros-v2")!.get(`${ORIGIN}/fr/heroes/layla`)!.text()).toBe("new");
  });

  it("keeps nothing but hero pages from a message, and nothing from elsewhere", async () => {
    await dispatch("message", { data: { type: "keep", url: "/fr/account" } });
    await dispatch("message", { data: { type: "keep", url: "https://example.com/fr/heroes/layla" } });
    expect(pages("heros-v2")).toEqual([]);
    expect(pages()).toEqual([]);
  });

  it("on a stalled network, shows a recent copy and refreshes it behind", async () => {
    stores.set("heros-v2", new Map([[`${ORIGIN}/fr/heroes/layla`, page("s-maxage=3600", "cached")]]));
    let answer!: (r: Response) => void;
    network = () => new Promise<Response>((r) => (answer = r)) as unknown as Response;
    vi.useFakeTimers();
    try {
      let response: Response | undefined;
      handlers.fetch({
        request: { url: `${ORIGIN}/fr/heroes/layla`, method: "GET", mode: "navigate", headers: new Headers(), referrer: "" },
        respondWith: (p: Promise<Response>) => p.then((r) => (response = r)),
        waitUntil: () => {},
      });
      await vi.advanceTimersByTimeAsync(4500);
      expect(await response!.text()).toBe("cached");
      answer(page("s-maxage=3600", "fresh"));
      await vi.advanceTimersByTimeAsync(10);
      expect(await stores.get("heros-v2")!.get(`${ORIGIN}/fr/heroes/layla`)!.text()).toBe("fresh");
    } finally {
      vi.useRealTimers();
    }
  });

  it("bounds the build-file cache, oldest first, keeping the files served since the worker started", async () => {
    const file = (name: string) => `${ORIGIN}/_next/static/chunks/${name}.js`;
    // Stored by an earlier life of the worker.
    stores.set("statique-v2", new Map(Array.from({ length: 300 }, (_, i) => [file(`old-${i}`), new Response("js")])));
    network = () => new Response("js", { status: 200 });
    const load = (name: string) => dispatch("fetch", { request: new Request(file(name)) });
    // The open page still uses the oldest file.
    await load("old-0");
    for (let i = 0; i < 5; i += 1) await load(`new-${i}`);
    const kept = pages("statique-v2");
    expect(kept).toHaveLength(300);
    expect(kept).toContain("/_next/static/chunks/old-0.js");
    expect(kept).not.toContain("/_next/static/chunks/old-1.js");
    expect(kept).not.toContain("/_next/static/chunks/old-5.js");
    expect(kept).toContain("/_next/static/chunks/old-6.js");
    expect(kept).toContain("/_next/static/chunks/new-4.js");
  });

  it("files the images a hero page asks for with that page", async () => {
    const image = (path: string, referrer: string) =>
      dispatch("fetch", { request: new Request(`${ORIGIN}${path}`, { referrer: `${ORIGIN}${referrer}` }) });
    network = () => new Response("img", { status: 200 });
    await image("/visuels/heros/layla/portrait.webp", "/fr/heroes/layla");
    await image("/visuels/items/blade.webp", "/fr/items");
    expect(pages("images-heros-v2")).toEqual(["/visuels/heros/layla/portrait.webp"]);
    expect(pages("images-v2")).toEqual(["/visuels/items/blade.webp"]);
    // Already in the shared cache: copied to the hero's.
    await image("/visuels/items/blade.webp", "/fr/heroes/layla");
    expect(pages("images-heros-v2")).toContain("/visuels/items/blade.webp");
  });
});
