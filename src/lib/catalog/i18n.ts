// Translations of the supplier's catalogue (which arrives in Ukrainian). Category names, spec
// names and values, and product names come from catalog/i18n.json, made by
// scripts/translate-catalog.mjs; anything missing there is shown as the supplier wrote it.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/dict";
import type { Item } from "./types";

type Tr = Partial<Record<Locale, string>>;
interface CatalogI18n {
  cats?: Record<string, Tr>; // by Ukrainian name
  keys?: Record<string, Tr>; // spec names
  vals?: Record<string, Tr>; // spec values
  names?: Record<string, Tr>; // product names, by SKU
}

// Units are few: translated here.
const UNITS: Record<string, Record<Locale, string>> = {
  "шт": { en: "pc", nl: "st", es: "ud", ru: "шт" },
  "к-т": { en: "set", nl: "set", es: "juego", ru: "к-т" },
  "Набор": { en: "set", nl: "set", es: "juego", ru: "набор" },
  "м.п.": { en: "lin. m", nl: "str. m", es: "m lin.", ru: "м.п." },
  "лист": { en: "sheet", nl: "plaat", es: "tablero", ru: "лист" },
  "м2": { en: "m²", nl: "m²", es: "m²", ru: "м²" },
  "рул": { en: "roll", nl: "rol", es: "rollo", ru: "рул" },
  "уп.": { en: "pack", nl: "pak", es: "paquete", ru: "уп." },
  "кг": { en: "kg", nl: "kg", es: "kg", ru: "кг" },
};

const FILE = path.join(process.cwd(), "catalog/i18n.json");
let data: { mtime: number; json: CatalogI18n } | null = null;
let loading: Promise<CatalogI18n> | null = null;

async function load(): Promise<CatalogI18n> {
  if (data) return data.json;
  loading ??= readFile(FILE, "utf8")
    .then((s) => JSON.parse(s) as CatalogI18n)
    .catch(() => ({}))
    .then((json) => {
      data = { mtime: Date.now(), json };
      return json;
    });
  return loading;
}

const byLang = new WeakMap<Item[], Map<Locale, Item[]>>();

/** The items with names, categories, specs and units in the visitor's language. */
export async function localize(items: Item[], lang: Locale): Promise<Item[]> {
  let perList = byLang.get(items);
  const hit = perList?.get(lang);
  if (hit) return hit;
  const tr = await load();
  const pick = (map: Record<string, Tr> | undefined, key: string) => map?.[key]?.[lang] || key;
  const out = items.map((it) => ({
    ...it,
    name: tr.names?.[it.sku]?.[lang] || it.name,
    unit: UNITS[it.unit]?.[lang] ?? it.unit,
    section: { ...it.section, name: pick(tr.cats, it.section.name) },
    sub: it.sub ? { ...it.sub, name: pick(tr.cats, it.sub.name) } : null,
    specs: it.specs.map(([k, v]) => [pick(tr.keys, k), pick(tr.vals, String(v))] as [string, string]),
  }));
  if (!perList) byLang.set(items, (perList = new Map()));
  perList.set(lang, out);
  return out;
}
