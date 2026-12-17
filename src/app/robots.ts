import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

const PRIVATE = ["/api/", "/*/account", "/*/login", "/*/u/"];

/** Named crawlers ignore the `*` group, so each group repeats the private routes. */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: ["/", "/api/v1/"], disallow: PRIVATE },
    ],
    sitemap: [`${site.url}/sitemap.xml`, `${site.url}/sitemap-images.xml`],
  };
}
