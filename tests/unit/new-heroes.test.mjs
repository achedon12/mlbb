import { describe, expect, it } from "vitest";
import { fillReleaseDates, listedNames, missingHeroes } from "../../scripts/new-heroes.mjs";

const page = (date) => ({ text: `{{Infobox hero\n|name=X\n|releasedate=${date}\n}}` });
const client = (pages) => ({ contents: async (names) => new Map(names.filter((n) => pages[n]).map((n) => [n, pages[n]])) });

describe("new heroes", () => {
  const catalogue = [{ slug: "miya" }, { slug: "yi-sun-shin" }];

  it("reads the names of the API's hero list", () => {
    expect(listedNames({ data: { records: [{ data: { hero: { data: { name: "Dori" } } } }, {}] } })).toEqual(["Dori"]);
    expect(listedNames(null)).toEqual([]);
  });

  it("finds a released hero the catalogue lacks, and no other", async () => {
    const found = await missingHeroes(["Miya", "Yi Sun-shin", "Dori"], catalogue, client({ Dori: page("2020-12-16") }));
    expect(found).toEqual(["Dori"]);
    expect(await missingHeroes(["Miya"], catalogue, client({}))).toEqual([]);
  });

  it("leaves out a hero listed ahead of its release", async () => {
    expect(await missingHeroes(["Dori"], catalogue, client({ Dori: page("2999-01-01") }))).toEqual([]);
  });

  it("trusts the game's list when Liquipedia has no page or no answer", async () => {
    expect(await missingHeroes(["Dori"], catalogue, client({}))).toEqual(["Dori"]);
    const down = { contents: async () => Promise.reject(new Error("HTTP 503")) };
    expect(await missingHeroes(["Dori"], catalogue, down)).toEqual(["Dori"]);
  });

  it("dates only the heroes the wiki has not dated", async () => {
    const heroes = [
      { name: "Dori", release: "TBA", year: "2026" },
      { name: "Miya", release: "14 July 2016", year: "2016" },
    ];
    await fillReleaseDates(heroes, client({ Dori: page("2026-12-16"), Miya: page("2000-01-01") }));
    expect(heroes.map((h) => [h.release, h.year])).toEqual([["16 December 2026", "2026"], ["14 July 2016", "2016"]]);
  });
});
