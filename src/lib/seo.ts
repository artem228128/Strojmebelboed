import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/dict";

/** The site's own address, for canonical links, hreflang and the sitemap. */
export const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");

/** Canonical address of a page and the same page in the other languages. `path` has no language: "catalog/all". */
export function alternates(lang: string, path = ""): Metadata["alternates"] {
  const at = (l: string) => `/${l}${path ? `/${path}` : ""}`;
  return { canonical: at(lang), languages: { ...Object.fromEntries(LOCALES.map((l) => [l, at(l)])), "x-default": at(DEFAULT_LOCALE) } };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const urlset = (paths: string[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${esc(SITE + p)}</loc></url>`).join("\n")}\n</urlset>`;
export const xml = (body: string) => new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" } });
