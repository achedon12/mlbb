import { ChannelType, RESTJSONErrorCodes, Routes } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { DeliveryService } from "../src/managers/delivery.js";
import { patchPollMessage, patchPollOptions, patchThreadName, PatchThreads, POLL_HOURS, type Adjustment } from "../src/managers/patch-thread.js";
import type { Announcement } from "../src/site/schemas.js";
import { DEFAULT_SUPPORT, type SupportSettings } from "../src/site/support.js";

const GUILD = "100000000000000001";
const CHANNEL = "200000000000000002";
const MESSAGE = "400000000000000004";
const THREAD = "700000000000000007";
const OTHER = "200000000000000099";

const adj = (name: string, type: string | null, slug = name.toLowerCase()): Adjustment => ({ name, slug, type });

describe("poll options", () => {
  it("keeps the buffed heroes, in the notes' order, once each", () => {
    const options = patchPollOptions([adj("Layla", "buff"), adj("Fanny", "nerf"), adj("Tigreal", "buff"), adj("Layla", "buff"), adj("Gord", "adjust"), adj("Nana", null)]);
    expect(options).toEqual(["Layla", "Tigreal"]);
  });

  it("stops at ten (Discord's limit) and cuts long names to 55 characters", () => {
    const many = Array.from({ length: 14 }, (_, i) => adj(`Hero ${i}`, "buff"));
    expect(patchPollOptions(many)).toHaveLength(10);
    const [long] = patchPollOptions([adj("x".repeat(80), "buff")]);
    expect([...long!].length).toBe(55);
  });

  it("makes no poll with fewer than two buffs", () => {
    expect(patchPollMessage("fr", "1.9.20", ["Layla"])).toBeNull();
    const poll = patchPollMessage("fr", "1.9.20", ["Layla", "Tigreal"])!;
    expect(poll.poll).toMatchObject({ duration: POLL_HOURS, allow_multiselect: false, answers: [{ poll_media: { text: "Layla" } }, { poll_media: { text: "Tigreal" } }] });
    expect(poll.allowed_mentions).toEqual({ parse: [] });
  });

  it("names the thread in the server's language", () => {
    expect(patchThreadName("fr", "1.9.20")).toBe("Patch 1.9.20 : buffé ou nerfé ?");
    expect(patchThreadName("en", "1.9.20")).toBe("Patch 1.9.20: buffed or nerfed?");
  });
});

function harness(settings: Partial<SupportSettings> = {}, post?: (route: string, options: { body?: unknown }) => unknown) {
  let stored: SupportSettings = { ...DEFAULT_SUPPORT, ...settings };
  const calls: { route: string; body: unknown }[] = [];
  const support = {
    settings: vi.fn(async () => stored),
    update: vi.fn(async (_g: string, patch: Partial<SupportSettings>) => (stored = { ...stored, ...patch })),
  };
  const rest = {
    post: vi.fn(async (route: string, options: { body?: unknown } = {}) => {
      calls.push({ route, body: options.body });
      if (post) return post(route, options);
      return { id: route.endsWith("/threads") ? THREAD : "800000000000000008" };
    }),
  };
  const threads = new PatchThreads({
    guildId: GUILD,
    support,
    adjustments: async () => [adj("Layla", "buff"), adj("Tigreal", "buff"), adj("Fanny", "nerf")],
    rest: rest as never,
  });
  return { threads, calls, stored: () => stored };
}

const announced = { guildId: GUILD, channelId: CHANNEL, messageId: MESSAGE, version: "1.9.20", locale: "fr" as const };

describe("patch threads", () => {
  it("opens a thread on the announcement with its poll, once per patch", async () => {
    const h = harness();
    expect(await h.threads.announced(announced)).toBe("opened");
    expect(h.calls[0]).toEqual({ route: Routes.threads(CHANNEL, MESSAGE), body: expect.objectContaining({ name: "Patch 1.9.20 : buffé ou nerfé ?" }) });
    const poll = h.calls.find((c) => (c.body as { poll?: unknown }).poll);
    expect(poll?.route).toBe(Routes.channelMessages(THREAD));
    expect(h.stored().patchThreadVersion).toBe("1.9.20");
    // A restart, a second delivery: nothing more.
    expect(await h.threads.announced(announced)).toBe("skipped");
    expect(h.calls.filter((c) => c.route.endsWith("/threads"))).toHaveLength(1);
  });

  it("opens it in the configured channel instead, linking the announcement", async () => {
    const h = harness({ patchThreadChannelId: OTHER });
    await h.threads.announced(announced);
    expect(h.calls[0]).toEqual({ route: Routes.threads(OTHER), body: expect.objectContaining({ type: ChannelType.PublicThread }) });
    expect(JSON.stringify(h.calls[1]!.body)).toContain(`/channels/${GUILD}/${CHANNEL}/${MESSAGE}`);
  });

  it("does nothing elsewhere, or when switched off", async () => {
    const h = harness({ patchThreadsOff: true });
    expect(await h.threads.announced(announced)).toBe("skipped");
    expect(await h.threads.announced({ ...announced, guildId: "100000000000000009" })).toBe("skipped");
    expect(h.calls).toEqual([]);
  });

  it("gives the version back when Discord refuses, and treats an existing thread as done", async () => {
    const refused = harness({ patchThreadVersion: "1.9.10" }, () => Promise.reject(Object.assign(new Error("Missing Permissions"), { code: 50013, status: 403 })));
    expect(await refused.threads.announced(announced)).toBe("failed");
    expect(refused.stored().patchThreadVersion).toBe("1.9.10");

    const exists = harness({}, () => Promise.reject(Object.assign(new Error("exists"), { code: RESTJSONErrorCodes.ThreadAlreadyCreatedForMessage, status: 400 })));
    expect(await exists.threads.announced(announced)).toBe("skipped");
    expect(exists.stored().patchThreadVersion).toBe("1.9.20");
  });
});

describe("delivery hook", () => {
  it("tells who follows a post where it went, and a throwing hook changes nothing", async () => {
    const announcement: Announcement = {
      id: 1,
      type: "patches",
      payload: { version: "1.9.20", url: "/patch-notes/1.9.20", counts: { buff: 2, nerf: 1, adjust: 0 }, heroes: [] },
      targets: [{ guildId: GUILD, channelId: CHANNEL, fallbackChannelId: null, roleId: null, locale: "fr" }],
    } as unknown as Announcement;
    const seen: unknown[] = [];
    const service = new DeliveryService({
      site: { pendingAnnouncements: async () => [announcement], reportDeliveries: async () => undefined },
      poster: { post: async () => ({ id: MESSAGE }) },
      siteUrl: "https://mlbbdex.com",
      onSent: (a, target, channelId, messageId) => {
        seen.push([a.type, target.guildId, channelId, messageId]);
        throw new Error("hook");
      },
    });
    const summary = await service.flush();
    expect(summary.sent).toBe(1);
    expect(seen).toEqual([["patches", GUILD, CHANNEL, MESSAGE]]);
  });
});
