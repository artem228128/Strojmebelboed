import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { connection } from "next/server";
import type { Dict, Locale } from "@/i18n/dict";
import { PRODUCTS, SECTIONS } from "./data";
import type { Item } from "./types";

// Supplier catalogue imported by scripts/import-viyar.mjs. The live import file (data/, not in git)
// wins locally; hosted builds use the packed copy in git (scripts/pack-catalog.mjs).
const FILE = path.join(process.cwd(), "data/viyar/products.jsonl");
const PACKED = path.join(process.cwd(), "catalog/products.jsonl.gz");

async function readSource(): Promise<{ mtime: number; read: () => Promise<string> } | null> {
  for (const [file, gz] of [[FILE, false], [PACKED, true]] as const) {
    try {
      const st = await stat(file);
      if (!st.size) continue;
      return { mtime: st.mtimeMs, read: async () => (gz ? gunzipSync(await readFile(file)).toString("utf8") : readFile(file, "utf8")) };
    } catch {
      // try the next source
    }
  }
  return null;
}

// Price policy: supplier prices are UAH incl. Ukrainian VAT 20 %. Converted to EUR excl. VAT,
// multiplied by the Strojmebelboed markup and shown incl. Dutch VAT 21 %. Set in .env.local.
const UAH_PER_EUR = Number(process.env.UAH_PER_EUR ?? 48);
const MARKUP = Number(process.env.CATALOG_MARKUP ?? 1);
const toEur = (uah: number) => Math.round(((uah / 1.2 / UAH_PER_EUR) * MARKUP * 1.21) * 100) / 100;

interface Raw {
  url: string;
  sku: string;
  name: string;
  brand: string | null;
  priceUAH: number | null;
  unit: string | null;
  availability: string | null;
  images: string[];
  categories: { name: string; url: string }[];
  specs: Record<string, string>;
}

import { localize } from "./i18n";

const slug = (url: string) => url.replace(/\/+$/, "").split("/").pop() ?? url;

// Category names come from the supplier's pages: decode HTML entities, and turn a leftover
// slug ("lakovani_paneli_dsp_egger") into readable words.
const ENT: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
function catName(name: string) {
  const n = name.replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENT[e.toLowerCase()] ?? m),
  );
  if (!/^[a-z0-9_-]+$/.test(n)) return n;
  const words = n.replace(/[_-]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

let cache: { mtime: number; loadedAt: number; items: Item[] } | null = null;
const RELOAD_MS = 60_000; // the file grows while an import runs: re-read at most once a minute

async function loadImported(): Promise<Item[] | null> {
  const src = await readSource();
  if (!src) return null;
  const mtime = src.mtime;
  if (cache && (cache.mtime === mtime || Date.now() - cache.loadedAt < RELOAD_MS)) return cache.items;
  const items: Item[] = [];
  const seen = new Set<string>();
  for (const line of (await src.read()).split("\n")) {
    if (!line) continue;
    let r: Raw;
    try {
      r = JSON.parse(line);
    } catch {
      continue; // a half-written last line during an import
    }
    if (!r.sku || seen.has(r.sku) || r.priceUAH == null || !r.categories?.length) continue;
    seen.add(r.sku);
    const [sec, sub] = r.categories;
    items.push({
      sku: r.sku,
      name: r.name,
      brand: r.brand ?? "—",
      price: toEur(r.priceUAH),
      unit: r.unit ?? "шт",
      inStock: r.availability === "InStock",
      images: r.images ?? [],
      section: { id: slug(sec.url), name: catName(sec.name) },
      sub: sub ? { id: slug(sub.url), name: catName(sub.name) } : null,
      specs: Object.entries(r.specs ?? {}),
      url: r.url,
      popularity: items.length,
    });
  }
  cache = { mtime, loadedAt: Date.now(), items };
  return items;
}

function demoItems(lang: Locale, t: Dict["catalog"]): Item[] {
  return PRODUCTS.map((p) => {
    const s = SECTIONS.find((x) => x.id === p.section)!;
    const sub = s.subs.find((x) => x.id === p.sub);
    return {
      sku: p.sku,
      name: p.name[lang],
      brand: p.brand,
      price: p.price,
      unit: t.units[p.unit],
      inStock: p.stock > 0,
      images: [],
      section: { id: s.id, name: s.name[lang] },
      sub: sub ? { id: sub.id, name: sub.name[lang] } : null,
      specs: p.specs.filter(([k]) => k !== "code" && k !== "brand").map(([k, v]) => [t.specs[k], typeof v === "number" ? v.toLocaleString(lang) : v]),
      visual: p.visual,
      color: p.color,
      plain: p.plain,
      decorId: p.decorId,
      popularity: p.popularity,
    };
  });
}

export async function getItems(lang: Locale, t: Dict["catalog"]) {
  // The catalogue file changes while the import runs, so it is always read at request time.
  await connection();
  const imported = await loadImported();
  if (!imported) return { items: demoItems(lang, t), source: "demo" as const };
  return { items: await localize(imported, lang), source: "supplier" as const };
}

export interface SectionInfo { id: string; name: string; count: number; image?: string; sample?: Item; subs: { id: string; name: string; count: number }[] }

export function sectionsOf(items: Item[]): SectionInfo[] {
  const map = new Map<string, SectionInfo & { subMap: Map<string, { id: string; name: string; count: number }> }>();
  for (const it of items) {
    let s = map.get(it.section.id);
    if (!s) map.set(it.section.id, (s = { ...it.section, count: 0, subs: [], subMap: new Map() }));
    s.count++;
    if (!s.image && it.images[0]) s.image = it.images[0];
    if (!s.sample || (!s.sample.color && it.color && !it.plain)) s.sample = it;
    if (it.sub) {
      const x = s.subMap.get(it.sub.id) ?? { ...it.sub, count: 0 };
      x.count++;
      s.subMap.set(it.sub.id, x);
    }
  }
  return [...map.values()].map(({ subMap, ...s }) => ({ ...s, subs: [...subMap.values()].sort((a, b) => b.count - a.count) }));
}

export const SORTS = ["popular", "priceAsc", "priceDesc", "name"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 48;

export interface Query { section?: string; sub?: string; brands: string[]; stock: boolean; q: string; sort: Sort; page: number }

export function runQuery(items: Item[], query: Query, lang: Locale) {
  const needle = query.q.trim().toLowerCase();
  const inScope = items.filter((p) => (!query.section || p.section.id === query.section) && (!query.sub || p.sub?.id === query.sub));
  const brandCount = new Map<string, number>();
  for (const p of inScope) if (p.brand) brandCount.set(p.brand, (brandCount.get(p.brand) ?? 0) + 1);
  const brands = [...brandCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([name, count]) => ({ name, count }));
  const list = inScope.filter(
    (p) => (!query.brands.length || query.brands.includes(p.brand)) && (!query.stock || p.inStock) && (!needle || p.name.toLowerCase().includes(needle) || p.sku === needle || p.brand.toLowerCase().includes(needle) || !!p.original?.toLowerCase().includes(needle)),
  );
  const cmp = {
    popular: (a: Item, b: Item) => a.popularity - b.popularity,
    priceAsc: (a: Item, b: Item) => a.price - b.price,
    priceDesc: (a: Item, b: Item) => b.price - a.price,
    name: (a: Item, b: Item) => a.name.localeCompare(b.name, lang),
  }[query.sort];
  list.sort(cmp);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), pages);
  return { total: list.length, page, pages, items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), brands };
}

export function parseQuery(sp: Record<string, string | string[] | undefined>, section?: string): Query {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const sort = (SORTS as readonly string[]).includes(one("sort")) ? (one("sort") as Sort) : "popular";
  return { section, sub: one("sub") || undefined, brands: one("brand").split(",").filter(Boolean), stock: one("stock") === "1", q: one("q"), sort, page: Number(one("page")) || 1 };
}
