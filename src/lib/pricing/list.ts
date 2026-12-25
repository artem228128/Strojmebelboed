// Reading a supplier's price list (CSV) and comparing it with the prices in use. Nothing here writes:
// a row that isn't clear is set aside with its reason and never touches the active prices.

/** Supplier price by product code: net price, its currency, and stock (null: not in the file, unknown). */
export type PriceMap = Record<string, [net: number, currency: "UAH" | "EUR", stock: boolean | null]>;

export interface Rejected { line: number; text: string; why: "noSku" | "badPrice" | "currency" | "conflict" | "columns" }
export interface Change { sku: string; name: string; before: number; after: number } // EUR excl. VAT
export interface Report {
  rows: number;
  accepted: number;
  unchanged: number;
  changed: number;
  duplicates: number;
  unknown: number; // codes the catalogue doesn't have
  unknownSample: string[];
  absent: number; // catalogue products the file doesn't mention: they keep their price
  up: number;
  down: number;
  big: Change[]; // moved by 30 % or more
  bigCount: number;
  sample: Change[];
  rejected: Rejected[];
  rejectedCount: number;
}

/** Splits CSV text into cells; handles quotes, and finds out whether ; , or a tab separates. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const head = src.slice(0, src.search(/\r?\n|$/));
  const sep = [";", "\t", ","].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      }
      else quoted = false;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === sep) endCell();
    else if (ch === "\n") {
      cell = cell.replace(/\r$/, "");
      endRow();
    }
    else cell += ch;
  }
  if (cell || row.length) endRow();
  return rows;
}

const COLUMN: Record<"sku" | "price" | "currency" | "stock", RegExp> = {
  sku: /^(sku|code|artik\w*|art\.?|код.*|артикул.*)$/i,
  price: /^(price|prijs|precio|ціна.*|цена.*)$/i,
  currency: /^(currency|valuta|moneda|валюта)$/i,
  stock: /^(stock|voorraad|наявність|наличие|остаток|залишок)$/i,
};
const number = (v: string) => {
  let s = v.replace(/[\s\u00A0']/g, "");
  // "1.234,56" and "1,234.56": the last separator is the decimal one.
  const c = s.lastIndexOf(",");
  const d = s.lastIndexOf(".");
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else s = s.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
};
const stockOf = (v: string): boolean | null => {
  const s = v.trim().toLowerCase();
  if (!s) return null;
  if (/^(0|no|nee|ні|нет|немає|false|под заказ|під замовлення)$/.test(s)) return false;
  return /^(\d+([.,]\d+)?|yes|ja|так|да|є|есть|true|в наявності|в наличии)$/.test(s) ? true : null;
};

/** Reads the file. `vat` is the percentage already in its prices (20 for Ukrainian shop prices). Null: no code or price column. */
export function readList(text: string, vat: number, fallback: "UAH" | "EUR"): { prices: PriceMap; rejected: Rejected[]; rows: number; duplicates: number } | null {
  const [head, ...body] = parseCsv(text);
  const at = (k: keyof typeof COLUMN) => (head ?? []).findIndex((h) => COLUMN[k].test(h.trim()));
  const col = { sku: at("sku"), price: at("price"), currency: at("currency"), stock: at("stock") };
  if (col.sku < 0 || col.price < 0) return null;
  const prices: PriceMap = {};
  const lines = new Map<string, { line: number; text: string }>();
  const clash = new Set<string>();
  const rejected: Rejected[] = [];
  let rows = 0;
  let duplicates = 0;
  body.forEach((r, i) => {
    if (r.every((x) => !x.trim())) return;
    rows++;
    const line = i + 2;
    const text = r.join(" | ").slice(0, 160);
    const no = (why: Rejected["why"]) => void rejected.push({ line, text, why });
    if (r.length <= Math.max(col.sku, col.price)) return no("columns");
    const sku = r[col.sku].trim(); // leading zeros are part of the code
    if (!sku) return no("noSku");
    const price = number(r[col.price]);
    if (!(price > 0) || price > 1e8) return no("badPrice");
    const cur = col.currency < 0 || !r[col.currency]?.trim() ? fallback : /^(uah|грн\.?|₴)$/i.test(r[col.currency].trim()) ? "UAH" : /^(eur|€)$/i.test(r[col.currency].trim()) ? "EUR" : null;
    if (!cur) return no("currency");
    const entry: PriceMap[string] = [Number((price / (1 + vat / 100)).toFixed(6)), cur, col.stock < 0 ? null : stockOf(r[col.stock] ?? "")];
    if (clash.has(sku)) return no("conflict");
    const prev = Object.hasOwn(prices, sku) ? prices[sku] : undefined;
    if (prev && JSON.stringify(prev) === JSON.stringify(entry)) return void duplicates++;
    if (prev) {
      // Two different prices for one code: neither can be trusted.
      rejected.push({ ...lines.get(sku)!, why: "conflict" });
      delete prices[sku];
      clash.add(sku);
      return no("conflict");
    }
    prices[sku] = entry;
    lines.set(sku, { line, text });
  });
  return { prices, rejected, rows, duplicates };
}

export interface Known { sku: string; name: string; cost: number; stock: boolean }
/** What the file would change. The result keeps every price in use that the file doesn't mention. */
export function compareList(read: NonNullable<ReturnType<typeof readList>>, active: PriceMap, known: Known[], uahPerEur: number): { merged: PriceMap; report: Report } {
  const by = new Map(known.map((k) => [k.sku, k]));
  const merged: PriceMap = { ...active };
  const changes: Change[] = [];
  const unknown: string[] = [];
  let unchanged = 0;
  let stockOnly = 0;
  for (const [sku, e] of Object.entries(read.prices)) {
    const k = by.get(sku);
    if (!k) {
      unknown.push(sku);
      continue;
    }
    merged[sku] = e;
    const after = Math.round((e[1] === "EUR" ? e[0] : e[0] / uahPerEur) * 100) / 100;
    if (Math.abs(after - k.cost) >= 0.01) changes.push({ sku, name: k.name, before: k.cost, after });
    else if (e[2] !== null && e[2] !== k.stock) stockOnly++;
    else unchanged++;
  }
  const move = (c: Change) => (c.before > 0 ? Math.abs(c.after / c.before - 1) : 1);
  changes.sort((a, b) => move(b) - move(a));
  const big = changes.filter((c) => move(c) >= 0.3);
  const accepted = Object.keys(read.prices).length - unknown.length;
  return {
    merged,
    report: {
      rows: read.rows, accepted, unchanged, changed: changes.length + stockOnly, duplicates: read.duplicates,
      unknown: unknown.length, unknownSample: unknown.slice(0, 20), absent: known.length - accepted,
      up: changes.filter((c) => c.after > c.before).length, down: changes.filter((c) => c.after < c.before).length,
      big: big.slice(0, 50), bigCount: big.length, sample: changes.slice(0, 50),
      rejected: read.rejected.sort((a, b) => a.line - b.line).slice(0, 200), rejectedCount: read.rejected.length,
    },
  };
}
