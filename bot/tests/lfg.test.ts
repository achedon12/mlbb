import { describe, expect, it, vi } from "vitest";
import {
  clampSlots,
  closeLfg,
  createLfg,
  isExpired,
  isFull,
  joinLfg,
  leaveLfg,
  LFG_TTL_MS,
  LfgManager,
  openSlots,
  sanitizeNote,
  type LfgCloseReason,
  type LfgPost,
  type LfgStore,
  type Render,
} from "../src/managers/lfg.js";
import { lfgButtonId, lfgMessage } from "../src/embeds/lfg.js";
import { makeView } from "../src/embeds/common.js";
import { inSupportGuild, supportCommandBodies } from "../src/discord/community.js";
import { COMMANDS } from "../src/commands/index.js";

const GUILD = "100000000000000001";
const CHANNEL = "200000000000000002";
const AUTHOR = "300000000000000003";
const A = "300000000000000004";
const B = "300000000000000005";
const C = "300000000000000006";
const NOW = 1_800_000_000_000;

const post = (over: Partial<LfgPost> = {}): LfgPost => ({
  ...createLfg(
    { messageId: "400000000000000001", guildId: GUILD, channelId: CHANNEL, author: { id: AUTHOR, badge: null }, mode: "ranked", rank: "epic", lane: "jungle", slots: 2, note: null },
    NOW,
  ),
  ...over,
});

describe("lfg rules", () => {
  it("counts slots with the author in the group", () => {
    const p = post();
    expect(p.members).toEqual([{ id: AUTHOR, badge: null }]);
    expect(openSlots(p)).toBe(2);
    expect(isFull(p)).toBe(false);
    expect(openSlots({ slots: 1, members: [{ id: AUTHOR, badge: null }, { id: A, badge: null }] })).toBe(0);
  });

  it("holds the slot count to 1–4", () => {
    expect(clampSlots(0)).toBe(1);
    expect(clampSlots(9)).toBe(4);
    expect(clampSlots(2.7)).toBe(2);
    expect(clampSlots(null)).toBe(4);
    expect(clampSlots(Number.NaN)).toBe(4);
  });

  it("expires after the TTL", () => {
    const p = post();
    expect(p.expiresAt).toBe(NOW + LFG_TTL_MS);
    expect(isExpired(p, NOW + LFG_TTL_MS - 1)).toBe(false);
    expect(isExpired(p, NOW + LFG_TTL_MS)).toBe(true);
  });

  it("joins, and closes itself when the last slot is taken", () => {
    const first = joinLfg(post(), { id: A, badge: null }, NOW);
    expect(first).toMatchObject({ ok: true, closed: null });
    if (!first.ok) throw new Error();
    const second = joinLfg(first.post, { id: B, badge: "500000000000000001" }, NOW);
    expect(second).toMatchObject({ ok: true, closed: "full" });
    if (!second.ok) throw new Error();
    expect(second.post.members.map((m) => m.id)).toEqual([AUTHOR, A, B]);
    expect(joinLfg(second.post, { id: C, badge: null }, NOW)).toEqual({ ok: false, reason: "full" });
  });

  it("refuses the author, a second join and an expired post", () => {
    const p = post();
    expect(joinLfg(p, { id: AUTHOR, badge: null }, NOW)).toEqual({ ok: false, reason: "author" });
    const joined = joinLfg(p, { id: A, badge: null }, NOW);
    if (!joined.ok) throw new Error();
    expect(joinLfg(joined.post, { id: A, badge: null }, NOW)).toEqual({ ok: false, reason: "already" });
    expect(joinLfg(p, { id: A, badge: null }, p.expiresAt)).toEqual({ ok: false, reason: "expired" });
  });

  it("leaves; the author closes instead; a stranger cannot leave", () => {
    const joined = joinLfg(post(), { id: A, badge: null }, NOW);
    if (!joined.ok) throw new Error();
    const left = leaveLfg(joined.post, A, NOW);
    expect(left).toMatchObject({ ok: true, closed: null });
    if (left.ok) expect(left.post.members.map((m) => m.id)).toEqual([AUTHOR]);
    expect(leaveLfg(joined.post, AUTHOR, NOW)).toEqual({ ok: false, reason: "author" });
    expect(leaveLfg(joined.post, B, NOW)).toEqual({ ok: false, reason: "not_member" });
  });

  it("is closed by its author or a moderator only", () => {
    expect(closeLfg(post(), AUTHOR, false)).toMatchObject({ ok: true, closed: "author" });
    expect(closeLfg(post(), A, true)).toMatchObject({ ok: true, closed: "moderator" });
    expect(closeLfg(post(), A, false)).toEqual({ ok: false, reason: "not_allowed" });
  });

  it("sanitizes the note: mentions, masked links, control characters, length", () => {
    expect(sanitizeNote("  hi <@123456789012345678> and <@&123456789012345678> in <#123456789012345678>  ")).toBe("hi and in");
    expect(sanitizeNote("@everyone come")).toBe("@\u200beveryone come");
    expect(sanitizeNote("[free](https://evil.example)")).toBe("[free] (https://evil.example)");
    expect(sanitizeNote("line\nbreak\u0000x")).toBe("line break x");
    expect(sanitizeNote("   ")).toBeNull();
    expect(sanitizeNote(null)).toBeNull();
    expect([...sanitizeNote("é".repeat(500))!].length).toBe(120);
  });
});

describe("lfg message", () => {
  const view = makeView("https://mlbbdex.com", "lfg");

  it("shows the buttons while open, the voice one only when configured", () => {
    const open = lfgMessage(view, post(), null);
    const ids = (m: typeof open) => m.components.flatMap((r) => r.components.map((c) => ("custom_id" in c ? c.custom_id : null)));
    expect(ids(open)).toEqual([lfgButtonId("join"), lfgButtonId("leave"), lfgButtonId("close")]);
    expect(ids(lfgMessage(view, post(), null, { voice: true }))).toContain(lfgButtonId("voice"));
    expect(JSON.stringify(open.embeds)).toContain(`<@${AUTHOR}>`);
  });

  it("drops the buttons once closed and says why", () => {
    const closed = lfgMessage(view, post(), "expired");
    expect(closed.components).toEqual([]);
    expect(JSON.stringify(closed.embeds)).toContain(view.t("ui.lfg.closed.expired"));
  });
});

describe("official server only", () => {
  it("matches the configured server, and nothing when unset", () => {
    expect(inSupportGuild({ SUPPORT_GUILD_ID: GUILD }, GUILD)).toBe(true);
    expect(inSupportGuild({ SUPPORT_GUILD_ID: GUILD }, "999999999999999999")).toBe(false);
    expect(inSupportGuild({ SUPPORT_GUILD_ID: undefined }, GUILD)).toBe(false);
    expect(inSupportGuild({ SUPPORT_GUILD_ID: GUILD }, null)).toBe(false);
  });

  it("registers the community commands there, never the global list unless it is the test server", () => {
    const names = (bodies: { name: string }[]) => bodies.map((b) => b.name).sort();
    expect(names(supportCommandBodies({ SUPPORT_GUILD_ID: GUILD, DEV_GUILD_ID: undefined }, true))).toEqual(["community", "lfg", "predictions", "staff"]);
    expect(supportCommandBodies({ SUPPORT_GUILD_ID: GUILD, DEV_GUILD_ID: undefined }, false)).toEqual([]);
    expect(supportCommandBodies({ SUPPORT_GUILD_ID: GUILD, DEV_GUILD_ID: GUILD }, true)).toHaveLength(COMMANDS.length + 4);
    expect(COMMANDS.map((c) => c.key)).not.toContain("lfg");
  });
});

class MemoryStore implements LfgStore {
  saved = new Map<string, LfgPost>();
  closed: string[] = [];
  constructor(initial: LfgPost[] = []) {
    for (const p of initial) this.saved.set(p.messageId, p);
  }
  list = async (guildId: string) => [...this.saved.values()].filter((p) => p.guildId === guildId);
  save = async (p: LfgPost) => {
    this.saved.set(p.messageId, p);
  };
  close = async (_guildId: string, messageId: string) => {
    this.closed.push(messageId);
    this.saved.delete(messageId);
  };
}

function setup(initial: LfgPost[] = [], now = () => NOW) {
  const store = new MemoryStore(initial);
  const edits: { post: LfgPost; closed: LfgCloseReason | null }[] = [];
  const edit: Render = async (p, closed) => {
    edits.push({ post: p, closed });
    return "ok";
  };
  const manager = new LfgManager({ store, edit, now });
  return { store, edits, manager };
}

describe("lfg manager", () => {
  it("keeps one open post per author and persists every change", async () => {
    const { store, manager } = setup();
    const p = post();
    await manager.add(p);
    expect(manager.openBy(GUILD, AUTHOR)?.messageId).toBe(p.messageId);
    expect(manager.openBy(GUILD, A)).toBeNull();
    const renders: (LfgCloseReason | null)[] = [];
    const render: Render = async (_p, closed) => {
      renders.push(closed);
      return "ok";
    };
    expect(await manager.join(p.messageId, { id: A, badge: null }, render)).toMatchObject({ ok: true, closed: null });
    expect(store.saved.get(p.messageId)?.members).toHaveLength(2);
    expect(await manager.join(p.messageId, { id: B, badge: null }, render)).toMatchObject({ ok: true, closed: "full" });
    expect(renders).toEqual([null, "full"]);
    // Full: closed, forgotten, the author may post again.
    expect(store.closed).toEqual([p.messageId]);
    expect(manager.openBy(GUILD, AUTHOR)).toBeNull();
    expect(await manager.join(p.messageId, { id: C, badge: null }, render)).toEqual({ ok: false, reason: "unknown" });
    manager.stop();
  });

  it("serializes two clicks racing for the last slot", async () => {
    const { manager } = setup();
    const p = post({ slots: 1 });
    await manager.add(p);
    const render: Render = () => new Promise((resolve) => setTimeout(() => resolve("ok"), 5));
    const [a, b] = await Promise.all([manager.join(p.messageId, { id: A, badge: null }, render), manager.join(p.messageId, { id: B, badge: null }, render)]);
    expect(a).toMatchObject({ ok: true, closed: "full" });
    expect(b).toEqual({ ok: false, reason: "unknown" });
    manager.stop();
  });

  it("falls back to editing the message when the interaction's update fails", async () => {
    const { manager, edits } = setup();
    const p = post();
    await manager.add(p);
    const failing: Render = async () => {
      throw new Error("interaction expired");
    };
    expect(await manager.join(p.messageId, { id: A, badge: null }, failing)).toMatchObject({ ok: true });
    expect(edits).toHaveLength(1);
    manager.stop();
  });

  it("closes on its timer", async () => {
    let now = NOW;
    const { manager, edits, store } = setup([], () => now);
    const p = post();
    await manager.add(p);
    now = p.expiresAt;
    await manager.expireNow(p.messageId);
    expect(edits.at(-1)?.closed).toBe("expired");
    expect(store.closed).toEqual([p.messageId]);
    expect(manager.open.size).toBe(0);
  });

  it("closes a post found expired on a click (its timer not run yet)", async () => {
    let now = NOW;
    const { manager } = setup([], () => now);
    const p = post();
    await manager.add(p);
    now = p.expiresAt + 1;
    const renders: (LfgCloseReason | null)[] = [];
    const outcome = await manager.join(p.messageId, { id: A, badge: null }, async (_p, closed) => {
      renders.push(closed);
      return "ok";
    });
    expect(outcome).toEqual({ ok: false, reason: "expired" });
    expect(renders).toEqual(["expired"]);
    manager.stop();
  });

  it("after a restart, closes the expired posts and watches the others", async () => {
    const live = post({ messageId: "400000000000000002", expiresAt: NOW + 1000 });
    const stale = post({ messageId: "400000000000000003", authorId: A, members: [{ id: A, badge: null }], expiresAt: NOW - 1 });
    const other = post({ messageId: "400000000000000004", guildId: "100000000000000009", expiresAt: NOW + 1000 });
    const { manager, edits, store } = setup([live, stale, other]);
    store.saved.set(other.messageId, other);
    expect(await manager.restore(GUILD)).toEqual({ restored: 1, closed: 1 });
    expect(edits.map((e) => [e.post.messageId, e.closed])).toEqual([[stale.messageId, "expired"]]);
    expect(store.closed).toEqual([stale.messageId]);
    expect(manager.openBy(GUILD, AUTHOR)?.messageId).toBe(live.messageId);
    expect(manager.open.has(other.messageId)).toBe(false);
    manager.stop();
  });

  it("forgets a post whose message was deleted", async () => {
    const store = new MemoryStore();
    const manager = new LfgManager({ store, edit: async () => "gone", now: () => NOW });
    const p = post();
    await manager.add(p);
    const failing: Render = async () => "failed";
    expect(await manager.join(p.messageId, { id: A, badge: null }, failing)).toEqual({ ok: false, reason: "unknown" });
    expect(store.closed).toEqual([p.messageId]);
    manager.stop();
  });

  it("creates the voice channel once, for members only", async () => {
    const { manager, store } = setup();
    const p = post();
    await manager.add(p);
    const create = vi.fn(async () => "600000000000000001");
    const render: Render = async () => "ok";
    expect(await manager.voice(p.messageId, B, () => true, create, render)).toEqual({ ok: false, reason: "not_member" });
    expect(await manager.voice(p.messageId, AUTHOR, () => true, create, render)).toEqual({ ok: true, channelId: "600000000000000001", created: true });
    expect(store.saved.get(p.messageId)?.voiceChannelId).toBe("600000000000000001");
    expect(await manager.voice(p.messageId, AUTHOR, () => true, create, render)).toEqual({ ok: true, channelId: "600000000000000001", created: false });
    expect(create).toHaveBeenCalledTimes(1);
    // Deleted since: a new one.
    expect(await manager.voice(p.messageId, AUTHOR, () => false, create, render)).toMatchObject({ ok: true, created: true });
    expect(create).toHaveBeenCalledTimes(2);
    manager.stop();
  });

  it("keeps working in memory when the site is down", async () => {
    const store: LfgStore = { list: async () => Promise.reject(new Error("down")), save: async () => Promise.reject(new Error("down")), close: async () => Promise.reject(new Error("down")) };
    const manager = new LfgManager({ store, edit: async () => "ok", now: () => NOW });
    const p = post();
    await manager.add(p);
    expect(await manager.join(p.messageId, { id: A, badge: null }, async () => "ok")).toMatchObject({ ok: true });
    // The restore says so, for the startup retry to try again later.
    await expect(manager.restore(GUILD)).rejects.toThrow("down");
    manager.stop();
  });
});
