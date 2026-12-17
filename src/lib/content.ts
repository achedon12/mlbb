import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import type { Article } from "./types";
import { guideHeadings, renderGuide, type GuideHeading } from "./guides";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { createT } from "@/i18n/translations";

/** Articles are Markdown in `content/`, read at build time: contributors never touch the code. */
const ROOT = path.join(process.cwd(), "content");

const SECTIONS = ["news", "patch-notes"] as const;
type Section = (typeof SECTIONS)[number];

function folderOf(section: Section, locale: Locale): string {
  const local = path.join(ROOT, locale, section);
  if (fs.existsSync(local) && fs.readdirSync(local).some((f) => f.endsWith(".md"))) return local;
  return path.join(ROOT, DEFAULT_LOCALE, section);
}

/** `locale` is the reader's, for the missing-title fallback. */
export function readFolder(folder: string, locale: Locale): Article[] {
  if (!fs.existsSync(folder)) return [];
  const t = createT(locale);

  return fs
    .readdirSync(folder)
    .filter((f) => f.endsWith(".md"))
    .map((file) => {
      const raw = fs.readFileSync(path.join(folder, file), "utf8");
      const { data, content } = matter(raw);

      return {
        // The date prefix is dropped (structured data carries it) and the rest encoded: a file name must never
        // form an executable link.
        slug: encodeURIComponent(file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "")),
        title: String(data.title ?? t("articleUI.untitled")),
        date: String(data.date ?? ""),
        summary: String(data.summary ?? ""),
        category: (data.category ?? "News") as Article["category"],
        author: String(data.author ?? "achedon12"),
        keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
        content,
      } satisfies Article;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function articles(section: Section, locale: Locale = DEFAULT_LOCALE): Article[] {
  return readFolder(folderOf(section, locale), locale);
}

export function allArticles(locale: Locale = DEFAULT_LOCALE): Article[] {
  return SECTIONS.flatMap((s) => articles(s, locale)).sort((a, b) => b.date.localeCompare(a.date));
}

export function article(section: Section, slug: string, locale: Locale = DEFAULT_LOCALE): Article | undefined {
  return articles(section, locale).find((a) => a.slug === slug);
}

/** An article whose slug names the version, patch analyses first, then the news. */
export function patchAnalysis(version: string, locale: Locale = DEFAULT_LOCALE): { article: Article; href: string } | null {
  const named = `patch-${version.replaceAll(".", "-")}`;
  for (const section of ["patch-notes", "news"] as const) {
    const found = articles(section, locale).find((a) => a.slug === named || a.slug.endsWith(`-${named}`));
    if (found) return { article: found, href: `/${section}/${found.slug}` };
  }
  return null;
}

export function toHtml(markdown: string): string {
  return marked.parse(markdown, { async: false });
}

/** Same rendering as a guide's, so news articles get a table of contents too. */
export function articleBody(markdown: string): { html: string; headings: GuideHeading[] } {
  return {
    html: renderGuide(markdown)
      .map((p) => (p.type === "html" ? p.html : ""))
      .join(""),
    headings: guideHeadings(markdown),
  };
}
