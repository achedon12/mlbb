import { describe, expect, it } from "vitest";
import { HISTORY_MAX, addToHistory, parseHistory, type RecentNickname } from "@/lib/nickname-history";

const entry = (text: string, at = 1): RecentNickname => ({ text, style: "bold", at });

describe("parseHistory", () => {
  it("reads a stored list back", () => {
    const list = [entry("𝐋𝐞𝐨", 2), { text: "ᴏᴍʙʀᴇ", style: "smallCaps", at: 1 }];
    expect(parseHistory(JSON.stringify(list))).toEqual(list);
  });

  it("returns nothing for missing or broken storage", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("")).toEqual([]);
    expect(parseHistory("{not json")).toEqual([]);
    expect(parseHistory(JSON.stringify({ text: "Leo" }))).toEqual([]);
  });

  it("drops malformed entries, unknown styles and duplicates", () => {
    const raw = JSON.stringify([
      entry("Leo"),
      { text: "Leo", style: "bold", at: 3 },
      { text: "", style: "bold", at: 1 },
      { text: "x".repeat(500), style: "bold", at: 1 },
      { text: "Mia", style: "comicSans", at: 1 },
      { text: "Mia", style: "italic", at: "yesterday" },
      null,
      "Leo",
      { text: "Mia", style: "italic", at: 4 },
    ]);
    expect(parseHistory(raw)).toEqual([entry("Leo"), { text: "Mia", style: "italic", at: 4 }]);
  });

  it("keeps at most HISTORY_MAX entries", () => {
    const raw = JSON.stringify(Array.from({ length: HISTORY_MAX + 3 }, (_, i) => entry(`n${i}`)));
    expect(parseHistory(raw)).toHaveLength(HISTORY_MAX);
  });
});

describe("addToHistory", () => {
  it("puts the newest first and moves a repeated nickname up instead of doubling it", () => {
    const list = [entry("A", 1), entry("B", 2)];
    expect(addToHistory(list, entry("C", 3)).map((x) => x.text)).toEqual(["C", "A", "B"]);
    expect(addToHistory(list, entry("B", 3))).toEqual([entry("B", 3), entry("A", 1)]);
  });

  it("forgets the oldest past HISTORY_MAX", () => {
    let list: RecentNickname[] = [];
    for (let i = 0; i < HISTORY_MAX + 2; i++) list = addToHistory(list, entry(`n${i}`, i));
    expect(list).toHaveLength(HISTORY_MAX);
    expect(list[0].text).toBe(`n${HISTORY_MAX + 1}`);
    expect(list.some((x) => x.text === "n0")).toBe(false);
  });
});
