import "server-only";
import { db } from "@/lib/server/db";
import type { Locale } from "@/i18n/dict";
import { LOCALES } from "@/i18n/dict";
import type { Item } from "./types";

// Admin changes to the catalogue, kept in the database and laid over the supplier's products when the
// catalogue is read. Every field is optional on an edit: what is not set keeps the supplier's value
// (and its automatic translation). A product added by hand carries every field itself.
export interface Edit {
  names?: Partial<Record<Locale, string>>;
  price?: number; // EUR incl. VAT
  inStock?: boolean;
  brand?: string;
  unit?: string;
  images?: string[];
  specs?: [string, string][];
  section?: { id: string; name: string };
  sub?: { id: string; name: string } | null;
}
export interface EditRow { sku: string; data: Edit; isNew: boolean; hidden: boolean; updatedAt: string }

// Each server instance re-reads the edits at most every 15 s; the instance that saves clears it at once.
let cache: { at: number; rows: Map<string, EditRow> } | null = null;
const TTL = 15_000;
export const clearEdits = () => {
  cache = null;
};

export async function loadEdits(): Promise<Map<string, EditRow>> {
  // The build prerenders the catalogue from the supplier's data alone: no database calls during a
  // build. Edits apply from the first request on (the section tree refreshes on its next save or hour).
  if (process.env.NEXT_PHASE === "phase-production-build") return new Map();
  if (cache && Date.now() - cache.at < TTL) return cache.rows;
  const rows = await db
    .all<{ sku: string; data: string; is_new: number; hidden: number; updated_at: string }>("SELECT sku, data, is_new, hidden, updated_at FROM catalog_edits")
    .catch(() => []);
  const map = new Map<string, EditRow>();
  for (const r of rows) {
    try {
      map.set(r.sku, { sku: r.sku, data: JSON.parse(r.data) as Edit, isNew: !!r.is_new, hidden: !!r.hidden, updatedAt: r.updated_at });
    } catch {
      // skip a broken row
    }
  }
  cache = { at: Date.now(), rows: map };
  return map;
}

export const pickName = (names: Edit["names"], lang: Locale) => names?.[lang]?.trim() || LOCALES.map((l) => names?.[l]?.trim()).find(Boolean) || "";

/** One item with an edit applied, in the visitor's language. */
export function applyEdit(it: Item, e: Edit, lang: Locale): Item {
  return {
    ...it,
    name: e.names?.[lang]?.trim() || it.name,
    price: e.price ?? it.price,
    inStock: e.inStock ?? it.inStock,
    brand: e.brand ?? it.brand,
    unit: e.unit ?? it.unit,
    images: e.images ?? it.images,
    specs: e.specs ?? it.specs,
    section: e.section ?? it.section,
    sub: e.sub === undefined ? it.sub : e.sub,
  };
}

/** A product added by hand, as an item. */
type Names = Map<string, string>;
export function newItem(row: EditRow, lang: Locale, popularity: number, names?: Names): Item | null {
  const e = row.data;
  const name = pickName(e.names, lang);
  if (!name || e.price == null || !e.section) return null;
  return {
    sku: row.sku,
    name,
    brand: e.brand ?? "",
    price: e.price,
    unit: e.unit ?? "",
    inStock: e.inStock ?? true,
    images: e.images ?? [],
    // Only the ids count: the names follow the visitor's language, as on the supplier's products.
    section: { id: e.section.id, name: names?.get(e.section.id) ?? e.section.name },
    sub: e.sub ? { id: e.sub.id, name: names?.get(`${e.section.id}/${e.sub.id}`) ?? e.sub.name } : null,
    specs: e.specs ?? [],
    popularity,
  };
}

export function sectionNames(items: Item[]): Names {
  const m: Names = new Map();
  for (const it of items) {
    if (!m.has(it.section.id)) m.set(it.section.id, it.section.name);
    if (it.sub && !m.has(`${it.section.id}/${it.sub.id}`)) m.set(`${it.section.id}/${it.sub.id}`, it.sub.name);
  }
  return m;
}

const merged = new WeakMap<Item[], Map<string, { rows: Map<string, EditRow>; out: Item[] }>>();

/** The visitor's catalogue: hidden products left out, edits applied, hand-added products included. */
export async function withEdits(items: Item[], lang: Locale): Promise<Item[]> {
  const rows = await loadEdits();
  if (!rows.size) return items;
  let per = merged.get(items);
  const hit = per?.get(lang);
  if (hit && hit.rows === rows) return hit.out;
  const out: Item[] = [];
  for (const it of items) {
    const r = rows.get(it.sku);
    if (!r) out.push(it);
    else if (!r.hidden) out.push(applyEdit(it, r.data, lang));
  }
  // Hand-added products go first in "popular" order, so they are seen.
  const names = sectionNames(items);
  let n = -rows.size;
  for (const r of rows.values()) {
    if (!r.isNew || r.hidden) continue;
    const it = newItem(r, lang, n++, names);
    if (it) out.push(it);
  }
  if (!per) merged.set(items, (per = new Map()));
  per.set(lang, { rows, out });
  return out;
}

export async function saveEdit(sku: string, data: Edit, opts: { isNew: boolean; hidden: boolean; by: string }) {
  await db.run(
    `INSERT INTO catalog_edits (sku, data, is_new, hidden, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
     ON CONFLICT(sku) DO UPDATE SET data = excluded.data, hidden = excluded.hidden, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    sku, JSON.stringify(data), opts.isNew ? 1 : 0, opts.hidden ? 1 : 0, opts.by,
  );
  clearEdits();
}

export async function deleteEdit(sku: string) {
  await db.run("DELETE FROM catalog_edits WHERE sku = ?", sku);
  clearEdits();
}
