import { OverwriteType, PermissionFlagsBits } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { makeView } from "../src/embeds/common.js";
import { TICKET_NEW_ID, TICKET_PICK_ID, ticketModalId, ticketOpeningMessage, ticketPanelMessage } from "../src/embeds/tickets.js";
import {
  applyTransition,
  cleanTicketText,
  formatTranscript,
  isTicketCategory,
  TICKET_BOT_PERMISSIONS,
  TICKET_DELETE_DELAY_MS,
  ticketChannelName,
  TicketManager,
  ticketOverwrites,
  ticketTransition,
  type Ticket,
  type TicketAction,
  type TicketActor,
  type TicketStatus,
  type TranscriptMeta,
} from "../src/managers/tickets.js";

const GUILD = "100000000000000001";
const CHANNEL = "200000000000000002";
const MEMBER = "300000000000000003";
const STAFF = "300000000000000004";
const STAFF_ROLE = "500000000000000005";
const BOT = "600000000000000006";
const NOW = 1_800_000_000_000;

const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  channelId: CHANNEL,
  userId: MEMBER,
  category: "bot",
  subject: "The bot does not answer",
  status: "open",
  claimedBy: null,
  closedBy: null,
  createdAt: NOW,
  closedAt: null,
  deleteAt: null,
  ...over,
});

describe("ticket state machine", () => {
  const table: [TicketStatus, TicketAction, TicketActor, TicketStatus | string][] = [
    ["open", "claim", "staff", "claimed"],
    ["open", "claim", "owner", "not_allowed"],
    ["claimed", "claim", "staff", "already_claimed"],
    ["closed", "claim", "staff", "closed"],
    ["open", "close", "owner", "closed"],
    ["claimed", "close", "staff", "closed"],
    ["open", "close", "other", "not_allowed"],
    ["closed", "close", "owner", "closed"],
    ["closed", "reopen", "staff", "open"],
    ["closed", "reopen", "owner", "not_allowed"],
    ["open", "reopen", "staff", "not_closed"],
    ["closed", "delete", "staff", "deleted"],
    ["closed", "delete", "owner", "not_allowed"],
    ["claimed", "delete", "staff", "not_closed"],
    ["deleted", "close", "staff", "unknown"],
  ];
  for (const [from, action, actor, expected] of table) {
    it(`${from} + ${action} by ${actor} → ${expected}`, () => {
      const result = ticketTransition(from, action, actor);
      expect(result.ok ? result.status : result.reason).toBe(expected);
    });
  }

  it("records who did what, and the deletion delay on close", () => {
    const claimed = applyTransition(ticket(), "claim", "claimed", STAFF, NOW);
    expect(claimed).toMatchObject({ status: "claimed", claimedBy: STAFF });
    const closed = applyTransition(claimed, "close", "closed", MEMBER, NOW);
    expect(closed).toMatchObject({ status: "closed", closedBy: MEMBER, closedAt: NOW, deleteAt: NOW + TICKET_DELETE_DELAY_MS });
    // Reopened: back to whoever had claimed it, the deletion cancelled.
    expect(applyTransition(closed, "reopen", "open", STAFF, NOW)).toMatchObject({ status: "claimed", closedBy: null, deleteAt: null });
    expect(applyTransition(ticket({ status: "closed" }), "reopen", "open", STAFF, NOW).status).toBe("open");
  });

  it("knows its categories only", () => {
    expect(isTicketCategory("site")).toBe(true);
    expect(isTicketCategory("__proto__")).toBe(false);
  });
});

describe("permission overwrites", () => {
  const subjects = { guildId: GUILD, userId: MEMBER, staffRoleId: STAFF_ROLE, botId: BOT };
  const of = (status: TicketStatus, id: string) => ticketOverwrites(subjects, status).find((o) => o.id === id)!;
  const has = (bits: bigint, flag: bigint) => (bits & flag) === flag;

  it("hides the channel from everyone but the member, the staff and the bot", () => {
    const everyone = of("open", GUILD);
    expect(everyone.type).toBe(OverwriteType.Role);
    expect(has(everyone.deny, PermissionFlagsBits.ViewChannel)).toBe(true);
    expect(ticketOverwrites(subjects, "open").map((o) => o.id)).toEqual([GUILD, MEMBER, STAFF_ROLE, BOT]);
    expect(of("open", MEMBER).type).toBe(OverwriteType.Member);
    expect(of("open", STAFF_ROLE).type).toBe(OverwriteType.Role);
  });

  it("lets the member write while open, read only once closed", () => {
    expect(has(of("open", MEMBER).allow, PermissionFlagsBits.SendMessages)).toBe(true);
    const closed = of("closed", MEMBER);
    expect(has(closed.allow, PermissionFlagsBits.ViewChannel)).toBe(true);
    expect(has(closed.allow, PermissionFlagsBits.SendMessages)).toBe(false);
    expect(has(closed.deny, PermissionFlagsBits.SendMessages)).toBe(true);
    expect(has(of("closed", STAFF_ROLE).allow, PermissionFlagsBits.SendMessages)).toBe(true);
  });

  it("gives the bot what it needs, and only permissions it is checked to hold", () => {
    const bot = of("open", BOT).allow;
    for (const flag of [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels]) {
      expect(has(bot, flag)).toBe(true);
    }
    for (const status of ["open", "closed"] as const) {
      for (const o of ticketOverwrites(subjects, status)) {
        expect(o.allow & ~TICKET_BOT_PERMISSIONS, `${status} ${o.id} allow`).toBe(0n);
        expect(o.deny & ~TICKET_BOT_PERMISSIONS, `${status} ${o.id} deny`).toBe(0n);
      }
    }
    expect(has(of("open", MEMBER).allow, PermissionFlagsBits.ManageMessages)).toBe(false);
  });
});

describe("member text", () => {
  it("strips control, zero-width and direction characters, folds spaces and blank lines", () => {
    expect(cleanTicketText("  hi\u0000 there​‮  you\t!  ", 100)).toBe("hi there you !");
    expect(cleanTicketText("a\r\n\r\n\r\n\r\nb", 100)).toBe("a\n\nb");
    expect(cleanTicketText("line one\nline two", 100, true)).toBe("line one line two");
  });

  it("cuts on whole characters", () => {
    expect(cleanTicketText("🎮".repeat(5), 3)).toBe("🎮🎮🎮");
  });

  it("names the channel by Discord's rules", () => {
    expect(ticketChannelName("site", "Léo The_Best!!", MEMBER)).toBe("ticket-site-leo-the-best");
    expect(ticketChannelName("other", "★★★", MEMBER)).toBe("ticket-other-0003");
    expect(ticketChannelName("bot", "x".repeat(80), MEMBER).length).toBeLessThanOrEqual(100);
  });
});

describe("transcript", () => {
  const meta: TranscriptMeta = {
    channelName: "ticket-bot-leo",
    category: "bot",
    subject: "Bot\u0000 broken",
    openedBy: { id: MEMBER, name: "Léo" },
    closedBy: { id: STAFF, name: "Mod" },
    claimedBy: STAFF,
    openedAt: Date.UTC(2026, 11, 17, 10, 0, 0),
    closedAt: Date.UTC(2026, 11, 17, 11, 30, 0),
    contentAvailable: true,
    truncated: false,
  };

  it("writes a header then every message, oldest first, attachments as links", () => {
    const text = formatTranscript(meta, [
      { authorId: STAFF, authorName: "Mod", bot: false, at: Date.UTC(2026, 11, 17, 10, 5), content: "Fixed?\nTry again", attachments: [], embeds: [] },
      {
        authorId: MEMBER,
        authorName: "Léo",
        bot: false,
        at: Date.UTC(2026, 11, 17, 10, 1),
        content: "<@everyone> look",
        attachments: [{ name: "shot.png", url: "https://cdn.discordapp.com/attachments/1/2/shot.png" }],
        embeds: [],
      },
      { authorId: BOT, authorName: "MLBBDex", bot: true, at: Date.UTC(2026, 11, 17, 10, 0), content: "", attachments: [], embeds: [{ title: "Bot broken", description: "It fails" }] },
    ]);
    expect(text).toContain("Ticket: #ticket-bot-leo");
    expect(text).toContain("Subject: Bot broken");
    expect(text).toContain("Opened by: Léo (300000000000000003) at 2026-12-17 10:00:00 UTC");
    expect(text).toContain("Closed by: Mod (300000000000000004) at 2026-12-17 11:30:00 UTC");
    const order = ["[embed] Bot broken - It fails", "<@everyone> look", "[attachment] shot.png: https://cdn.discordapp.com/attachments/1/2/shot.png", "Fixed?\n    Try again"];
    const positions = order.map((s) => text.indexOf(s));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(text).toContain("MLBBDex [bot]");
    expect(text).not.toContain("\u0000");
    expect(text).not.toContain("Message Content");
  });

  it("says when Discord withheld the text, or when the oldest were left out", () => {
    const text = formatTranscript({ ...meta, contentAvailable: false, truncated: true }, []);
    expect(text).toContain("Message Content intent is off");
    expect(text).toContain("Messages: 0 (the oldest left out");
  });
});

describe("ticket messages", () => {
  const view = makeView("https://mlbbdex.com", "tickets");

  it("the panel offers every category and the button", () => {
    const panel = ticketPanelMessage(view, true);
    const ids = JSON.stringify(panel.components);
    expect(ids).toContain(TICKET_PICK_ID);
    expect(ids).toContain(TICKET_NEW_ID);
    expect(ids).toContain("Open a ticket");
    expect(panel.allowed_mentions).toEqual({ parse: [] });
    expect(JSON.stringify(ticketPanelMessage(view, false).components)).not.toContain(TICKET_PICK_ID);
    expect(ticketModalId("idea")).toBe("ticket:modal:idea");
  });

  it("the first message pings the staff role only, and escapes what the member typed", () => {
    const body = ticketOpeningMessage(view, ticket({ subject: "[free](https://evil.example) **x**" }), "@everyone help <@123456789012345678>", STAFF_ROLE);
    expect(body.allowed_mentions).toEqual({ parse: [], roles: [STAFF_ROLE], users: [] });
    expect(body.content).toContain(`<@&${STAFF_ROLE}>`);
    const embed = body.embeds![0]!;
    expect(embed.title).toContain("\\[free");
    expect(embed.title).toContain("\\*\\*x\\*\\*");
    expect(JSON.stringify(body.components)).toContain("ticket:close");
    expect(JSON.stringify(body.components)).toContain("ticket:claim");
  });
});

describe("ticket manager", () => {
  const setup = (stored: Ticket[] = [], existing = new Set([CHANNEL])) => {
    let now = NOW;
    const saved: Ticket[] = [];
    const deleted: string[] = [];
    const manager = new TicketManager({
      store: { list: async () => stored, save: async (_g, t) => void saved.push(t) },
      exists: (_g, id) => existing.has(id),
      deleteChannel: async (id) => {
        deleted.push(id);
        return "ok";
      },
      now: () => now,
    });
    return { manager, saved, deleted, tick: (ms: number) => (now += ms) };
  };

  it("one ticket per member and category, one opening at a time", async () => {
    const { manager } = setup();
    const release = manager.reserve(GUILD, MEMBER, "bot");
    expect(release).not.toBeNull();
    expect(manager.reserve(GUILD, MEMBER, "bot")).toBeNull();
    release!();
    await manager.add(GUILD, ticket());
    expect(manager.reserve(GUILD, MEMBER, "bot")).toBeNull();
    expect(manager.openOf(GUILD, MEMBER, "bot")?.channelId).toBe(CHANNEL);
    // Another category is free.
    expect(manager.reserve(GUILD, MEMBER, "site")).not.toBeNull();
  });

  it("applies an action only when its effects succeed, and saves it", async () => {
    const { manager, saved } = setup();
    await manager.add(GUILD, ticket());
    const failed = manager.act(CHANNEL, "close", "owner", MEMBER, async () => {
      throw new Error("Missing Permissions");
    });
    await expect(failed).rejects.toThrow();
    expect(manager.get(CHANNEL)?.status).toBe("open");

    const refused = await manager.act(CHANNEL, "claim", "owner", MEMBER, async () => undefined);
    expect(refused).toEqual({ ok: false, reason: "not_allowed" });

    const done = await manager.act(CHANNEL, "close", "owner", MEMBER, async (next) => {
      expect(next.status).toBe("closed");
    });
    expect(done.ok).toBe(true);
    expect(saved.at(-1)).toMatchObject({ status: "closed", closedBy: MEMBER });
    manager.stop();
  });

  it("refuses a second change while one runs", async () => {
    const { manager } = setup();
    await manager.add(GUILD, ticket());
    let finish!: () => void;
    const first = manager.act(CHANNEL, "claim", "staff", STAFF, () => new Promise<void>((resolve) => (finish = resolve)));
    expect(await manager.act(CHANNEL, "close", "staff", STAFF, async () => undefined)).toEqual({ ok: false, reason: "busy" });
    finish();
    expect((await first).ok).toBe(true);
  });

  it("deletes a closed ticket's channel once due, after a restart too", async () => {
    vi.useFakeTimers();
    try {
      const due = ticket({ channelId: "200000000000000010", status: "closed", closedAt: NOW - 1, deleteAt: NOW - 1 });
      const later = ticket({ channelId: "200000000000000011", status: "closed", closedAt: NOW, deleteAt: NOW + 60_000, category: "site" });
      const gone = ticket({ channelId: "200000000000000012", category: "idea" });
      const { manager, deleted, saved, tick } = setup([due, later, gone], new Set([due.channelId, later.channelId]));
      await manager.restore(GUILD);
      // A ticket whose channel was deleted while the bot was away: deleted too.
      expect(saved.find((t) => t.channelId === gone.channelId)?.status).toBe("deleted");
      await vi.advanceTimersByTimeAsync(0);
      expect(deleted).toEqual([due.channelId]);
      tick(60_000);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(deleted).toEqual([due.channelId, later.channelId]);
      expect(manager.count(GUILD)).toBe(0);
      expect(manager.openOf(GUILD, MEMBER, "site")).toBeUndefined();
      manager.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it("a reopened ticket is not deleted", async () => {
    vi.useFakeTimers();
    try {
      const { manager, deleted, tick } = setup();
      await manager.add(GUILD, ticket());
      await manager.act(CHANNEL, "close", "staff", STAFF, async () => undefined);
      await manager.act(CHANNEL, "reopen", "staff", STAFF, async () => undefined);
      tick(TICKET_DELETE_DELAY_MS + 1);
      await vi.advanceTimersByTimeAsync(TICKET_DELETE_DELAY_MS + 1);
      expect(deleted).toEqual([]);
      expect(manager.get(CHANNEL)?.status).toBe("open");
      manager.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it("forgets a ticket whose channel was deleted by hand", async () => {
    const { manager, saved } = setup();
    await manager.add(GUILD, ticket());
    await manager.channelGone(CHANNEL);
    expect(manager.get(CHANNEL)).toBeUndefined();
    expect(saved.at(-1)?.status).toBe("deleted");
  });
});
