import { resolve } from "node:path";
import type { NextConfig } from "next";
import { version } from "./package.json";
import { LOCALES } from "./src/i18n/config";
import advance from "./src/data/game/advance-server.json";

/** Date of the latest documented Advance Server version (see src/lib/advance-fresh.ts). */
const advanceLatest = advance.versions.map((v: { date?: string | null }) => v.date ?? "").filter(Boolean).sort().at(-1) ?? "";

/**
 * Content Security Policy. Pages are prerendered and cached, so no per-request
 * nonce, and Next's inline scripts change every build, so no hashes: scripts keep
 * `'unsafe-inline'` and everything else is locked down.
 */
function contentSecurityPolicy({ wasm = false } = {}): string {
  const development = process.env.NODE_ENV === "development";
  let matomo = "";
  try {
    if (process.env.NEXT_PUBLIC_MATOMO_URL) matomo = new URL(process.env.NEXT_PUBLIC_MATOMO_URL).origin;
  } catch {
    // Malformed URL: the tracker would not load either.
  }
  // Bot dashboard avatars, only when the bot is deployed.
  const discord = /^\d{17,20}$/.test(process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID?.trim() ?? "") ? "https://cdn.discordapp.com" : "";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // React's development build evaluates code for its call stacks.
    // The screenshot reader's worker (`/ocr/`, see the headers) compiles WebAssembly.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(development ? ["'unsafe-eval'"] : []),
      ...(wasm ? ["'wasm-unsafe-eval'"] : []),
      matomo,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      "https://static.wikia.nocookie.net",
      "https://akmpicture.youngjoygame.com",
      "https://akmweb.youngjoygame.com",
      discord,
      matomo,
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", matomo, ...(development ? ["ws:", "wss:"] : [])],
    "media-src": ["'self'", "blob:"],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives).map(([name, sources]) =>
    [name, ...sources.filter(Boolean)].join(" "),
  );
  if (!development) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

const nextConfig: NextConfig = {
  output: "standalone",
  // Otherwise Next generates agent instruction files at the repository root.
  agentRules: false,
  reactStrictMode: true,
  // Read from disk at render time, so pages rendered on demand need them in the standalone folder.
  outputFileTracingIncludes: {
    "/**": ["./content/*/lore/*.json", "./content/fr/editorial/*.md", "./content/fr/editorial/patchs/*.md", "./content/fr/editorial/tier-list/*.md"],
  },
  poweredByHeader: false,
  // The root does not render <html>: without this, an unknown address outside any locale is a 500.
  experimental: { globalNotFound: true },
  // The container is read-only: pages rendered on demand go to the writable `.next/cache/pages`.
  cacheHandler: resolve("cache-handler.mjs"),
  compress: true,
  env: { VERSION_SITE: version, ADVANCE_LATEST: advanceLatest },

  images: {
    // The wiki stays allowed only for images embedded in the patch notes.
    remotePatterns: [
      { protocol: "https", hostname: "static.wikia.nocookie.net" },
      { protocol: "https", hostname: "akmpicture.youngjoygame.com" },
      { protocol: "https", hostname: "akmweb.youngjoygame.com" },
    ],
    formats: ["image/avif", "image/webp"],
    // 50: darkened backgrounds (detail page banner); 75: everything else.
    qualities: [50, 75],
  },

  // Old French addresses, already indexed and shared.
  async redirects() {
    return [
      { source: "/heros/:path*", destination: "/heroes/:path*", permanent: true },
      { source: "/objets/:path*", destination: "/items/:path*", permanent: true },
      { source: "/emblemes", destination: "/emblems", permanent: true },
      { source: "/actualites/:path*", destination: "/news/:path*", permanent: true },
      { source: "/veille", destination: "/watch", permanent: true },
      { source: "/comparateur", destination: "/compare", permanent: true },
      { source: "/modes-de-jeu/:path*", destination: "/game-modes/:path*", permanent: true },
      { source: "/a-propos", destination: "/about", permanent: true },
      { source: "/mentions-legales", destination: "/legal", permanent: true },
      { source: "/confidentialite", destination: "/privacy", permanent: true },
      { source: "/compte", destination: "/account", permanent: true },
      { source: "/connexion", destination: "/login", permanent: true },
      // Visuals were once named `.png`; those addresses are in Google Images and service worker caches.
      { source: "/visuels/:path(.*)\\.png", destination: "/visuels/:path.webp", permanent: true },
      // A config redirect keeps it a real 308: the page route would stream and lose the status.
      {
        source: `/:locale(${LOCALES.join("|")})/account/progress`,
        destination: "/:locale/account#progress",
        permanent: true,
      },
      // Withdrawn articles.
      {
        source: "/:locale/news/:slug(khufra-domine-la-file-classee|comprendre-la-reduction-de-soins|lane-experience-gagner-sans-tuer)",
        destination: "/:locale/news",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      // A cached service worker would delay the offline cache update.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      // A visual path is written once and never rewritten, so a month of cache is safe.
      {
        source: "/visuels/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/:chemin*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
          { key: "Content-Security-Policy", value: contentSecurityPolicy() },
          // No `preload` on purpose: leaving the browser preload list takes months.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // The OCR worker runs under its own script's policy, so only it may compile WebAssembly.
      // Listed last, this rule replaces the header above for these paths.
      {
        source: "/ocr/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy({ wasm: true }) },
          { key: "Cache-Control", value: "public, max-age=604800" },
        ],
      },
    ];
  },
};

export default nextConfig;
