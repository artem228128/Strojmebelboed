// The configurator's materials from the real catalogue (catalog/cfg-materials.json, built by
// scripts/build-cfg-materials.mjs): prices in EUR, names in the visitor's language.
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/dict";
import { translatorFor } from "@/lib/catalog/i18n";
import { currentPricer, type Pricer } from "@/lib/catalog/source";
import { DEMO_SET, SHADE_COLOR, SLOTS, withFallbacks, type Board, type EdgeRef, type Group, type HwOption, type MaterialSet, type Slot } from "./materials";

interface RawEdge { sku: string; name: string; t: number; priceUAH: number }
interface RawBoard {
  sku: string; name: string; brand: string; code: string | null; kind: "chip" | "mdf"; group: Group; shade: string | null; gloss: boolean; grain: "long" | "cross";
  L: number; W: number; T: number; priceUAH: number; image: string | null; inStock: boolean; usage: ("body" | "front")[];
  edge?: { body?: RawEdge; front?: RawEdge; near?: boolean };
}
interface RawHw { sku: string; name: string; priceUAH: number; unit: string; len: number | null; image: string | null; inStock: boolean }
interface Raw { boards: RawBoard[]; hdf: { sku: string; name: string; L: number; W: number; priceUAH: number }[]; hardware: Partial<Record<Slot, RawHw[]>> }

const FILE = path.join(process.cwd(), "catalog/cfg-materials.json");
let raw: Promise<Raw | null> | null = null;
const cache = new Map<Locale, { key: string; set: Promise<MaterialSet> }>();

const hidden = /\s*\(?в[іi]яр\)?/gi;

async function build(lang: Locale, p: Pricer): Promise<MaterialSet> {
  const r = await (raw ??= readFile(FILE, "utf8").then((s) => JSON.parse(s) as Raw).catch(() => null));
  if (!r?.boards?.length) return DEMO_SET;
  const t = await translatorFor(lang);
  const name = (s: string) => t(s.replace(hidden, "")).replace(/\s{2,}/g, " ").trim();
  const edge = (e?: RawEdge): EdgeRef | undefined => (e ? { sku: e.sku, name: name(e.name), t: e.t, cost: p.cost(e.sku, e.priceUAH), price: p.price(e.sku, e.priceUAH) } : undefined);
  const boards: Board[] = r.boards.map((b) => ({
    sku: b.sku,
    name: name(b.name),
    brand: b.brand,
    code: b.code,
    kind: b.kind,
    group: b.group,
    shade: b.shade ? t(b.shade) : null,
    gloss: b.gloss,
    grain: b.grain,
    L: b.L,
    W: b.W,
    T: b.T,
    cost: p.cost(b.sku, b.priceUAH),
    price: p.price(b.sku, b.priceUAH),
    image: b.image,
    color: (b.shade && SHADE_COLOR[b.shade]) || "#d8d2c6",
    inStock: p.stock(b.sku, b.inStock),
    usage: b.usage,
    edge: b.edge ? { body: edge(b.edge.body), front: edge(b.edge.front), near: b.edge.near } : undefined,
  }));
  const hw: Partial<Record<Slot, HwOption[]>> = {};
  for (const s of SLOTS)
    hw[s] = (r.hardware[s] ?? []).map((o) => ({ sku: o.sku, name: name(o.name), cost: p.cost(o.sku, o.priceUAH), price: p.price(o.sku, o.priceUAH), unit: o.unit, len: o.len, image: o.image, inStock: p.stock(o.sku, o.inStock) }));
  const h = r.hdf[0];
  return withFallbacks({
    real: true,
    boards,
    hdf: h ? { sku: h.sku, name: name(h.name), L: h.L, W: h.W, cost: p.cost(h.sku, h.priceUAH), price: p.price(h.sku, h.priceUAH) } : DEMO_SET.hdf,
    hw,
    edgeFallback: DEMO_SET.edgeFallback,
  });
}

/** The set at today's prices. `fresh` when the result is kept in a page cache. */
export async function getMaterials(lang: Locale, fresh = false): Promise<MaterialSet> {
  const p = await currentPricer(fresh);
  let hit = cache.get(lang);
  if (hit?.key !== p.key) cache.set(lang, (hit = { key: p.key, set: build(lang, p) }));
  return hit!.set;
}
