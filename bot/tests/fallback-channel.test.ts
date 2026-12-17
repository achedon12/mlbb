import { describe, expect, it } from "vitest";
import { fallbackChannel, type PostableChannel } from "../src/discord/fallback-channel.js";

const text = (id: string, name: string): PostableChannel => ({ id, name, type: "text" });

describe("fallbackChannel", () => {
  it("prefers a chat or bot channel over the first one", () => {
    expect(fallbackChannel([text("1", "lfg"), text("2", "💬・general")])).toBe("2");
    expect(fallbackChannel([text("1", "clips"), text("2", "bot-commands")])).toBe("2");
    expect(fallbackChannel([text("1", "obrolan-umum")])).toBe("1");
  });

  it("falls back to the first channel in the server's order", () => {
    expect(fallbackChannel([text("1", "lfg"), text("2", "clips")])).toBe("1");
  });

  it("never picks rules, news, welcome, logs, staff or announcement channels", () => {
    const channels: PostableChannel[] = [
      text("1", "📜・rules"),
      text("2", "règlement"),
      { id: "3", name: "news", type: "announcement" },
      text("4", "annonces"),
      text("5", "welcome"),
      text("6", "mod-logs"),
      text("7", "staff-chat"),
      text("8", "pengumuman"),
    ];
    expect(fallbackChannel(channels)).toBeNull();
  });

  it("leaves out the channels Discord marks as rules or moderator updates, and NSFW ones", () => {
    expect(fallbackChannel([text("1", "general"), text("2", "chat")], ["1"])).toBe("2");
    expect(fallbackChannel([text("1", "general")], [null, "1", undefined])).toBeNull();
  });

  it("answers null for a server with no channel at all", () => {
    expect(fallbackChannel([])).toBeNull();
  });
});
