// A kit: catalogue products sold together. Required parts can't be left out without losing the price.
import type { Locale } from "@/i18n/dict";
import { cents } from "@/lib/pricing/money";

export interface KitPart { sku: string; qty: number; required: boolean; note?: string }
export interface KitData { names: Partial<Record<Locale, string>>; texts: Partial<Record<Locale, string>>; parts: KitPart[] }
export interface KitLine extends KitPart { name: string; price: number; unit: string; inStock: boolean; image?: string; found: boolean }

export interface KitState {
  lines: { sku: string; qty: number; included: boolean }[];
  /** Required parts taken out by the client, and parts the catalogue no longer has. */
  removed: string[];
  gone: string[];
  onOrder: string[];
  /** Null while something required is missing: a part of a kit has no kit price. */
  total: number | null;
}
export function kitState(parts: KitLine[], off: ReadonlySet<string>, count: number): KitState {
  const lines = parts.map((p) => ({ sku: p.sku, qty: p.qty * count, included: !off.has(p.sku) && p.found }));
  const removed = parts.filter((p) => p.required && p.found && off.has(p.sku)).map((p) => p.sku);
  const gone = parts.filter((p) => p.required && (!p.found || p.price <= 0)).map((p) => p.sku);
  const inn = parts.filter((_, i) => lines[i].included);
  return {
    lines, removed, gone, onOrder: inn.filter((p) => !p.inStock).map((p) => p.sku),
    total: removed.length || gone.length || !inn.length ? null : cents(inn.reduce((a, p) => a + p.price * p.qty * count, 0)),
  };
}

export type KitError = { line: number; code: "format" | "qty" | "duplicate" | "unknown" };
/** Reads "code; quantity; required or optional; note", one part per line. */
export function readParts(text: string, known: ReadonlySet<string>): { parts: KitPart[]; errors: KitError[] } {
  const parts: KitPart[] = [];
  const errors: KitError[] = [];
  text.split("\n").forEach((raw, i) => {
    if (!raw.trim()) return;
    const [sku = "", qty = "", need = "", ...note] = raw.split(";").map((x) => x.trim());
    const n = Number(qty.replace(",", "."));
    const bad = (code: KitError["code"]) => void errors.push({ line: i + 1, code });
    if (!sku || !/^[+-]?$/.test(need)) return bad("format");
    if (!(n > 0) || n > 9999 || !Number.isInteger(n)) return bad("qty");
    if (parts.some((p) => p.sku === sku)) return bad("duplicate");
    if (!known.has(sku)) return bad("unknown");
    parts.push({ sku, qty: n, required: need !== "-", ...(note.length ? { note: note.join("; ").slice(0, 200) } : {}) });
  });
  return { parts, errors };
}
export const partsText = (parts: KitPart[]) => parts.map((p) => [p.sku, p.qty, p.required ? "+" : "-", ...(p.note ? [p.note] : [])].join("; ")).join("\n");
