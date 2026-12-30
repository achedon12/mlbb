import { afterEach, describe, expect, it, vi } from "vitest";
import { detailMatch, resetBreakers } from "@/lib/mlbb-auth";
import { detailMatch as detailRaw, ME } from "./player-samples";

/** An unsigned JWT carrying the player's ID and server, as the service issues them. */
function tokenFor(roleId: number, zoneId: number, salt: string): string {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "none" })}.${part({ Ext: { roleId, zoneId }, salt })}.x`;
}

function service() {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      calls.push(url);
      return Promise.resolve(new Response(JSON.stringify(detailRaw(84, [10, 11, 12, 13, 14], true)), { status: 200 }));
    }),
  );
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetBreakers();
});

describe("detailMatch shared between the players of a match", () => {
  it("asks the service once for two players of the same match", async () => {
    const calls = service();
    const me = await detailMatch(tokenFor(ME.roleId, ME.zoneId, "a"), 40, "4143043017340290910");
    // An ally of the sample match (role 1000, same server), signed in with another token.
    const ally = await detailMatch(tokenFor(1000, ME.zoneId, "b"), 40, "4143043017340290910");
    expect(me.status).toBe("ok");
    expect(ally).toEqual(me);
    expect(calls).toHaveLength(1);
  });

  it("never hands the shared copy to a player who is not in the match", async () => {
    const calls = service();
    await detailMatch(tokenFor(ME.roleId, ME.zoneId, "a"), 40, "4143043017340290911");
    await detailMatch(tokenFor(999_999, ME.zoneId, "c"), 40, "4143043017340290911");
    // The stranger's request goes to the service, which decides what they may see.
    expect(calls).toHaveLength(2);
  });
});

describe("the shared budget for arena.rone.dev", () => {
  it("lets 15 calls start at once, then 3 a second, whoever makes them", async () => {
    vi.useFakeTimers();
    try {
      const calls = service();
      const burst = Array.from({ length: 30 }, (_, i) =>
        detailMatch(tokenFor(ME.roleId, ME.zoneId, `burst-${i}`), 40, String(5000 + i)),
      );
      await vi.advanceTimersByTimeAsync(0);
      expect(calls).toHaveLength(15);
      await vi.advanceTimersByTimeAsync(1_100);
      expect(calls).toHaveLength(18);
      // The last ones would wait past 5 s: refused at once, the page says "unavailable".
      await vi.advanceTimersByTimeAsync(10_000);
      const results = await Promise.all(burst);
      expect(calls.length).toBeLessThanOrEqual(30);
      expect(results.filter((r) => r.status === "unavailable").length).toBe(30 - calls.length);
    } finally {
      vi.useRealTimers();
    }
  });
});
