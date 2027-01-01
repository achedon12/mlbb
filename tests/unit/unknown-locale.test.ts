import { describe, expect, it } from "vitest";
import { createT, messagesClient, messagesFor, messagesPage } from "@/i18n/translations";
import type { Locale } from "@/i18n/config";

// `/api/heroes` renders the heroes page with "api" as the locale before the layout answers 404.
const unknown = "api" as Locale;

describe("an unknown locale", () => {
  it("falls back on the default catalog instead of crashing", () => {
    expect(() => messagesClient(unknown)).not.toThrow();
    expect(() => messagesPage(unknown, ["pages"])).not.toThrow();
    expect(messagesFor(unknown)).toBe(messagesFor("en"));
    expect(createT(unknown)("pages.notFound.title")).toBe(createT("en")("pages.notFound.title"));
  });

  it("never reads a catalog from the object prototype", () => {
    expect(messagesFor("constructor" as Locale)).toBe(messagesFor("en"));
  });
});
