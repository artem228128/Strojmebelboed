// The shape of the price rules and the checks on them. No values here: this file may reach the admin's
// browser, the numbers come from the database (see store.server.ts).
import { isDay } from "@/lib/dates";
import { contribution, priceForMargin, cents } from "./money";

export interface Zone {
  name: string;
  from: number; // first four digits of the postcode
  to: number;
  delivery: number | null; // extra on top of the base delivery, EUR excl. VAT; null: on request
  assembly: number | null; // extra on top of the base installation; null: on request
}
export interface Rules {
  method: "markup" | "margin";
  markup: number; // % on cost
  margin: number; // % of the net price
  fee: number; // payment commission, % of the net price
  cutPerM: number;
  edgePerM: number;
  drillPerPart: number;
  waste: number; // % of board lost on single fronts
  design: number; // % of production cost
  packaging: number; // % of production cost
  transportBase: number;
  transportPerM3: number;
  assemblyShare: number; // % of production cost
  assemblyBase: number;
  minOrder: number; // smallest net price of an order
  minContribution: number; // % of the net price that must be left
  uahPerEur: number;
  catalogMarkup: number; // % on the supplier's price for products sold as they are
  validDays: number; // how long an estimate stands
  checkedUntil: string | null; // after this day no full price is given until the rules are checked again
  zones: Zone[];
}
export interface RulesVersion { rev: number; rules: Rules }

export const NUMBERS = {
  markup: [0, 500], margin: [0, 90], fee: [0, 20], cutPerM: [0, 100], edgePerM: [0, 100], drillPerPart: [0, 100], waste: [0, 100], design: [0, 100], packaging: [0, 100],
  transportBase: [0, 5000], transportPerM3: [0, 5000], assemblyShare: [0, 100], assemblyBase: [0, 5000], minOrder: [0, 100000], minContribution: [0, 90], uahPerEur: [1, 1000], catalogMarkup: [0, 500], validDays: [1, 365],
} as const satisfies Partial<Record<keyof Rules, readonly [number, number]>>;
export type NumberKey = keyof typeof NUMBERS;

export type RuleError = { field: string; code: "range" | "margin" | "zone" | "zoneOverlap" | "date" };

export function rulesErrors(r: Rules): RuleError[] {
  const out: RuleError[] = [];
  for (const [k, [min, max]] of Object.entries(NUMBERS) as [NumberKey, readonly [number, number]][]) if (typeof r[k] !== "number" || !Number.isFinite(r[k]) || r[k] < min || r[k] > max) out.push({ field: k, code: "range" });
  if (r.method === "margin" && priceForMargin(1, r.margin / 100, r.fee / 100) === null) out.push({ field: "margin", code: "margin" });
  if (r.checkedUntil !== null && !isDay(r.checkedUntil)) out.push({ field: "checkedUntil", code: "date" });
  const ok = (v: number | null) => v === null || (Number.isFinite(v) && v >= 0 && v <= 5000);
  r.zones.forEach((z, i) => {
    if (!z.name.trim() || !Number.isInteger(z.from) || !Number.isInteger(z.to) || z.from < 1000 || z.to > 9999 || z.from > z.to || !ok(z.delivery) || !ok(z.assembly)) out.push({ field: `zones.${i}`, code: "zone" });
    else if (r.zones.some((y, k) => k < i && y.from <= z.to && z.from <= y.to)) out.push({ field: `zones.${i}`, code: "zoneOverlap" });
  });
  return out;
}

/** The four digits of a Dutch postcode, or null. */
export function postcodeDigits(v: string | null | undefined): number | null {
  const m = /^\s*([1-9]\d{3})\s*([a-z]{2})?\s*$/i.exec(v ?? "");
  return m ? Number(m[1]) : null;
}

/** The worked example of the specification (section 17): if the arithmetic ever breaks, nothing is published. */
export function formulaOk(): boolean {
  const net = priceForMargin(2140, 0.2, 0.02);
  if (net !== 2743.59) return false;
  const a = contribution(net, 2140, 0.02);
  const b = contribution(net - 100, 2140, 0.02);
  return a.commission === 54.87 && a.left === 548.72 && b.left === 450.72 && b.share < 0.2 && cents(net * 0.21) === 576.15 && cents(net + cents(net * 0.21)) === 3319.74;
}
