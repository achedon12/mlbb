import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const recordAnnouncements = vi.hoisted(() => vi.fn());
const flushAnnouncements = vi.hoisted(() => vi.fn());
vi.mock("@/lib/bot/announcement-store", () => ({ recordAnnouncements }));
vi.mock("@/lib/bot/client", () => ({ flushAnnouncements }));
vi.mock("@/lib/bot/config", () => ({ botConfig: () => ({}) }));
vi.mock("@/lib/bot/guild-store", () => ({ purgeExpired: async () => ({ guilds: 0, logs: 0 }) }));
vi.mock("@/lib/discord-profile/store", () => ({ purgeStaleCards: async () => 0 }));
vi.mock("@/lib/linked-roles/store", () => ({ dropOrphanLinkedRoles: async () => 0 }));
const log = vi.hoisted(() => vi.fn(async () => undefined));
const logError = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/log", () => ({ log, logError }));

import { RETRIES, RETRY_MS, startBotChores } from "@/lib/bot/startup";

describe("bot chores at startup", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    recordAnnouncements.mockReset();
    flushAnnouncements.mockReset().mockResolvedValue(undefined);
    log.mockClear();
    logError.mockClear();
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("records a minute later the announcements a busy database refused", async () => {
    recordAnnouncements.mockRejectedValueOnce(new Error("connection timeout")).mockResolvedValue(1);
    startBotChores();
    await vi.advanceTimersByTimeAsync(0);
    expect(flushAnnouncements).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(flushAnnouncements).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10 * RETRY_MS);
    expect(recordAnnouncements).toHaveBeenCalledTimes(2);
  });

  it("stops trying until the next round when the database stays down", async () => {
    recordAnnouncements.mockRejectedValue(new Error("down"));
    startBotChores();
    await vi.advanceTimersByTimeAsync(30 * RETRY_MS);
    expect(recordAnnouncements).toHaveBeenCalledTimes(1 + RETRIES);
  });

  it("only warns while a slow database at boot can still answer on a retry", async () => {
    recordAnnouncements.mockRejectedValueOnce(new Error("Connection terminated due to connection timeout")).mockResolvedValue(0);
    startBotChores();
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(logError).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith("warning", "discord bot: chores postponed", expect.objectContaining({ retriesLeft: RETRIES }));
  });

  it("records an error once the retries run out", async () => {
    recordAnnouncements.mockRejectedValue(new Error("down"));
    startBotChores();
    await vi.advanceTimersByTimeAsync(30 * RETRY_MS);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
