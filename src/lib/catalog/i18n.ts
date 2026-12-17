// Translations of the supplier's catalogue, which arrives in Ukrainian. Section and spec names are
// translated one by one in catalog/i18n.json; product names and spec values go through the
// dictionary translator (./translate.ts). Rebuild the JSON with scripts/build-catalog-i18n.mjs.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "@/i18n/dict";
import type { Item } from "./types";
import { makeTranslator, type Translator, type WordDict } from "./translate";

type Tr = Partial<Record<Locale, string>>;
interface CatalogI18n {
  cats?: Record<string, Tr>;
  keys?: Record<string, Tr>;
  words?: WordDict;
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
let loading: Promise<CatalogI18n> | null = null;
const load = () =>
  (loading ??= readFile(FILE, "utf8")
    .then((s) => JSON.parse(s) as CatalogI18n)
    .catch((): CatalogI18n => ({})));

const translators = new Map<Locale, Translator>();
const byLang = new WeakMap<Item[], Map<Locale, Item[]>>();

/** The supplier's own house brand: not shown on this site. */
const HIDDEN_BRAND = /^\s*в[іi]яр\s*$/i;
const stripBrand = (s: string) => s.replace(/\s*\(в[іi]яр\)/gi, "").trim();

/** The items with names, categories, specs and units in the visitor's language. */
export async function localize(items: Item[], lang: Locale): Promise<Item[]> {
  let perList = byLang.get(items);
  const hit = perList?.get(lang);
  if (hit) return hit;
  const tr = await load();
  let t = translators.get(lang);
  if (!t) translators.set(lang, (t = makeTranslator(tr.words ?? {}, lang)));
  const fixed = (map: Record<string, Tr> | undefined, key: string) => map?.[key]?.[lang] || t(key);
  const out = items.map((it) => ({
    ...it,
    name: t(stripBrand(it.name)),
    original: it.name,
    brand: HIDDEN_BRAND.test(it.brand) ? "" : t(it.brand),
    unit: UNITS[it.unit]?.[lang] ?? it.unit,
    section: { ...it.section, name: fixed(tr.cats, it.section.name) },
    sub: it.sub ? { ...it.sub, name: fixed(tr.cats, it.sub.name) } : null,
    specs: it.specs.filter(([, v]) => !HIDDEN_BRAND.test(String(v))).map(([k, v]) => [fixed(tr.keys, k), t(String(v))] as [string, string]),
  }));
  if (!perList) byLang.set(items, (perList = new Map()));
  perList.set(lang, out);
  return out;
}

/** Spec names that make poor filters (maker, seller, weight, area, codes), in the visitor's language. */
const NO_FACET = /^(Виробник|Продавець|Гарантія|Код|Вага|Площа|Об'єм|Артикул|Штрих)/;
const skipCache = new Map<Locale, Set<string>>();
export async function facetSkip(lang: Locale): Promise<Set<string>> {
  const hit = skipCache.get(lang);
  if (hit) return hit;
  const tr = await load();
  const out = new Set<string>();
  for (const [uk, row] of Object.entries(tr.keys ?? {})) if (NO_FACET.test(uk)) out.add(row[lang] || uk);
  skipCache.set(lang, out);
  return out;
}

/** Translates one catalogue text (a name, a value) into the visitor's language. */
export async function translatorFor(lang: Locale): Promise<(s: string) => string> {
  const tr = await load();
  let t = translators.get(lang);
  if (!t) translators.set(lang, (t = makeTranslator(tr.words ?? {}, lang)));
  return (s: string) => t!(stripBrand(s));
}
