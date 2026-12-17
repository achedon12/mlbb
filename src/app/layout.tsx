import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import { THEME_COLORS } from "@/lib/theme";
import "./globals.css";

/** The `[locale]` layout renders `<html>`; this root only holds the site-wide metadata. */
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.name,
  authors: [{ name: site.author, url: `https://github.com/${site.author}` }],
  creator: site.author,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  category: "games",
  appleWebApp: { title: site.name, statusBarStyle: "black" },
};

/* A theme forced in the footer rewrites both tags to its own ground (src/lib/theme.ts). */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
