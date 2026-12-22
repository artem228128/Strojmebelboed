import { LOCALES } from "@/i18n/dict";
import { SITE, xml } from "@/lib/seo";

// Index: one file with the pages, one per language with the products (a file may hold 50,000 links).
export function GET() {
  const files = ["pages", ...LOCALES.map((l) => `products-${l}`)];
  return xml(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `<sitemap><loc>${SITE}/sitemaps/${f}.xml</loc></sitemap>`).join("\n")}\n</sitemapindex>`);
}
