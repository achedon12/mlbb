import type { Metadata } from "next";
import { LOCALES, LOCALE_HTML, type Locale } from "@/i18n/config";
import "./globals.css";

/**
 * 404 outside a language: the root renders no `<html>`, so without this page an unknown address
 * was a 500. Its own document, hard-coded texts.
 */
export const metadata: Metadata = {
  title: "404 — MLBBDex",
  robots: { index: false },
};

/** A language added to LOCALES without its text fails the type check. */
const TEXTS: Record<Locale, string> = {
  fr: "Page introuvable",
  en: "Page not found",
  it: "Pagina non trovata",
  es: "Página no encontrada",
  id: "Halaman tidak ditemukan",
  fil: "Hindi nahanap ang page",
  th: "ไม่พบหน้านี้",
  pt: "Página não encontrada",
  ru: "Страница не найдена",
};

export default function GlobalNotFoundPage() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-night-950 px-4 py-12 text-center text-chalk-100">
        {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
        <img src="/mascot/dex-pointe.webp" alt="" width={227} height={250} className="dex-idle" />
        <p aria-hidden className="score score-outline mt-2 text-[7rem]">404</p>
        <h1 className="display-caps mt-3 text-5xl">{TEXTS.en}</h1>
        <div aria-hidden className="eclat mt-4 h-[3px] w-24" />
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {LOCALES.map((l) => (
            <li key={l}>
              <a
                href={`/${l}`}
                hrefLang={LOCALE_HTML[l]}
                className="btn btn-secondary btn-sm"
              >
                {TEXTS[l]} · {l.toUpperCase()}
              </a>
            </li>
          ))}
        </ul>
      </body>
    </html>
  );
}
