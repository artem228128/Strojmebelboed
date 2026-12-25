import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { getDict, type Dict, type Locale } from "@/i18n/dict";
import { PRODUCTS, SECTIONS } from "./data";
import { cents } from "@/lib/pricing/money";
import type { PriceMap } from "@/lib/pricing/list";
import type { Rules } from "@/lib/pricing/rules";
import { currentPriceList, currentRules } from "@/lib/pricing/store.server";
import type { Item } from "./types";
import { withEdits } from "./edits";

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
// multiplied by the Strojmebelboed markup and shown incl. Dutch VAT 21 %. The rate and the markup are
// price rules, set in the admin panel; a price list uploaded there replaces the imported prices.
export interface Pricer {
  key: string; // changes when any price may have changed
  /** EUR excl. VAT: what the workshop pays. */
  cost: (sku: string, uah: number) => number;
  /** EUR incl. VAT: what the shop asks. */
  price: (sku: string, uah: number) => number;
  stock: (sku: string, imported: boolean) => boolean;
}
export function pricer(r: Pick<Rules, "uahPerEur" | "catalogMarkup">, prices: PriceMap, key: string): Pricer {
  const net = (sku: string, uah: number) => {
    const e = Object.hasOwn(prices, sku) ? prices[sku] : undefined;
    return e ? (e[1] === "EUR" ? e[0] : e[0] / r.uahPerEur) : uah / 1.2 / r.uahPerEur;
  };
  return {
    key,
    cost: (sku, uah) => cents(net(sku, uah)),
    price: (sku, uah) => cents(net(sku, uah) * (1 + r.catalogMarkup / 100) * 1.21),
    stock: (sku, imported) => (Object.hasOwn(prices, sku) ? prices[sku][2] ?? imported : imported),
  };
}
export async function currentPricer(fresh = false): Promise<Pricer> {
  const [v, l] = await Promise.all([currentRules(fresh), currentPriceList(fresh)]);
  return pricer(v.rules, l.prices, `${v.rev}|${l.rev}`);
}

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

let cache: { mtime: number; loadedAt: number; items: Item[]; uah: number[] } | null = null;
let priced: { of: Item[]; key: string; items: Item[] } | null = null;
const RELOAD_MS = 60_000; // the file grows while an import runs: re-read at most once a minute

/** The supplier's products at today's prices. */
async function loadImported(fresh = false): Promise<Item[] | null> {
  const base = await readImported();
  if (!base) return null;
  const p = await currentPricer(fresh);
  if (priced?.of !== base.items || priced.key !== p.key)
    priced = { of: base.items, key: p.key, items: base.items.map((it, i) => ({ ...it, price: p.price(it.sku, base.uah[i]), inStock: p.stock(it.sku, it.inStock) })) };
  return priced.items;
}

/** The supplier's price of every product, for comparing a new price list with. */
export async function getCosts() {
  await connection();
  const base = await readImported();
  if (!base) return [];
  const p = await currentPricer(true);
  return base.items.map((it, i) => ({ sku: it.sku, name: it.name, cost: p.cost(it.sku, base.uah[i]), stock: p.stock(it.sku, it.inStock) }));
}

async function readImported(): Promise<{ items: Item[]; uah: number[] } | null> {
  const src = await readSource();
  if (!src) return null;
  const mtime = src.mtime;
  if (cache && (cache.mtime === mtime || Date.now() - cache.loadedAt < RELOAD_MS)) return cache;
  const items: Item[] = [];
  const uah: number[] = [];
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
    uah.push(r.priceUAH);
    const [sec, sub] = r.categories;
    items.push({
      sku: r.sku,
      name: r.name,
      brand: r.brand ?? "—",
      price: 0, // set in loadImported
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
  cache = { mtime, loadedAt: Date.now(), items, uah };
  return cache;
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
  return { items: await withEdits(await localize(imported, lang), lang), source: "supplier" as const };
}

/** The supplier's products in the visitor's language, before admin edits: for the admin panel. */
export async function getBaseItems(lang: Locale) {
  await connection();
  const imported = await loadImported();
  return imported ? localize(imported, lang) : [];
}

/**
 * The section tree for the catalogue index and the header menu. The catalogue only changes with a
 * deploy (or an import run locally), so the tree is cached for an hour instead of being rebuilt,
 * with the whole catalogue translated, on every visit.
 */
export async function getSectionTree(lang: Locale) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const t = getDict(lang).catalog;
  const imported = await loadImported(true);
  const items = imported ? await withEdits(await localize(imported, lang), lang) : demoItems(lang, t);
  return { sections: sectionsOf(items), total: items.length, source: imported ? ("supplier" as const) : ("demo" as const) };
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

export interface Query {
  section?: string;
  sub?: string;
  brands: string[];
  stock: boolean;
  q: string;
  sort: Sort;
  page: number;
  min?: number;
  max?: number;
  specs: Record<string, string[]>; // spec name -> chosen values
}

export type Facet = { key: string; values: { value: string; count: number }[] };

const FACETS_MAX = 8;
const VALUES_MAX = 100;
const numeric = (v: string) => Number(v.replace(",", ".").replace(/[^\d.]/g, ""));

/** Spec filters for the products in scope: names most products carry, with 2..100 values each. */
function facetsOf(scope: Item[], skip: Set<string>): Map<string, Set<string>> {
  const seen = new Map<string, Map<string, number>>();
  for (const p of scope)
    for (const [k, v] of p.specs) {
      if (skip.has(k) || !v) continue;
      let m = seen.get(k);
      if (!m) seen.set(k, (m = new Map()));
      m.set(v, (m.get(v) ?? 0) + 1);
    }
  const min = Math.max(6, scope.length * 0.2);
  return new Map(
    [...seen.entries()]
      .map(([k, m]) => [k, m, [...m.values()].reduce((a, b) => a + b, 0)] as const)
      .filter(([, m, n]) => n >= min && m.size >= 2 && m.size <= VALUES_MAX)
      .sort((a, b) => b[2] - a[2])
      .slice(0, FACETS_MAX)
      .map(([k, m]) => [k, new Set(m.keys())]),
  );
}

export function runQuery(items: Item[], query: Query, lang: Locale, skip: Set<string> = new Set()) {
  const needle = query.q.trim().toLowerCase();
  const inScope = items.filter((p) => (!query.section || p.section.id === query.section) && (!query.sub || p.sub?.id === query.sub));
  const prices = inScope.map((p) => p.price).filter((n) => n > 0);
  const priceRange = { min: prices.length ? Math.floor(Math.min(...prices)) : 0, max: prices.length ? Math.ceil(Math.max(...prices)) : 0 };

  // Each test leaves one group out, so a group's counts show what picking there would give.
  const chosen = Object.entries(query.specs).filter(([, v]) => v.length);
  const spec = (p: Item, k: string) => p.specs.find(([n]) => n === k)?.[1];
  const base = (p: Item) =>
    (!query.stock || p.inStock) &&
    (query.min === undefined || p.price >= query.min) &&
    (query.max === undefined || p.price <= query.max) &&
    (!needle || p.name.toLowerCase().includes(needle) || p.sku === needle || p.brand.toLowerCase().includes(needle) || !!p.original?.toLowerCase().includes(needle));
  const brandOk = (p: Item) => !query.brands.length || query.brands.includes(p.brand);
  const specsOk = (p: Item, except?: string) => chosen.every(([k, vs]) => k === except || vs.includes(spec(p, k) ?? ""));

  const pool = inScope.filter(base);
  const brandCount = new Map<string, number>();
  for (const p of pool) if (p.brand && specsOk(p)) brandCount.set(p.brand, (brandCount.get(p.brand) ?? 0) + 1);
  for (const b of query.brands) if (!brandCount.has(b)) brandCount.set(b, 0);
  const brands = [...brandCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([name, count]) => ({ name, count }));

  const facetKeys = query.section ? facetsOf(inScope, skip) : new Map<string, Set<string>>();
  for (const [k, vs] of chosen) if (!facetKeys.has(k)) facetKeys.set(k, new Set(vs));
  const facets: Facet[] = [...facetKeys.entries()].map(([key, all]) => {
    const count = new Map<string, number>([...all].map((v) => [v, 0]));
    for (const p of pool) {
      if (!brandOk(p) || !specsOk(p, key)) continue;
      const v = spec(p, key);
      if (v !== undefined && count.has(v)) count.set(v, count.get(v)! + 1);
    }
    const values = [...count.entries()].map(([value, n]) => ({ value, count: n }));
    const nums = values.every((v) => !Number.isNaN(numeric(v.value)) && /\d/.test(v.value));
    values.sort(nums ? (a, b) => numeric(a.value) - numeric(b.value) : (a, b) => b.count - a.count || a.value.localeCompare(b.value, lang));
    return { key, values };
  });

  const list = pool.filter((p) => brandOk(p) && specsOk(p));
  const cmp = {
    popular: (a: Item, b: Item) => a.popularity - b.popularity,
    priceAsc: (a: Item, b: Item) => a.price - b.price,
    priceDesc: (a: Item, b: Item) => b.price - a.price,
    name: (a: Item, b: Item) => a.name.localeCompare(b.name, lang),
  }[query.sort];
  list.sort(cmp);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), pages);
  return { total: list.length, page, pages, items: list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), brands, facets, priceRange };
}

/** A spec choice in the address: "name~value", one `f` parameter each. */
export const SPEC_SEP = "~";

export function parseQuery(sp: Record<string, string | string[] | undefined>, section?: string): Query {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const all = (k: string) => (Array.isArray(sp[k]) ? sp[k] : sp[k] ? [sp[k]] : []) as string[];
  const sort = (SORTS as readonly string[]).includes(one("sort")) ? (one("sort") as Sort) : "popular";
  const num = (k: string) => {
    const n = Number(one(k));
    return one(k) !== "" && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const specs: Record<string, string[]> = {};
  for (const f of all("f")) {
    const i = f.indexOf(SPEC_SEP);
    if (i > 0) (specs[f.slice(0, i)] ??= []).push(f.slice(i + 1));
  }
  return { section, sub: one("sub") || undefined, brands: one("brand").split(",").filter(Boolean), stock: one("stock") === "1", q: one("q"), sort, page: Number(one("page")) || 1, min: num("min"), max: num("max"), specs };
}
