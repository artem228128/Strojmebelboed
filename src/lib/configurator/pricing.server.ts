// What a design costs and what the client pays. Server only: costs, the markup and every other
// commercial coefficient stay here. A browser gets the public price from POST /api/estimates.
import "server-only";
import { VAT } from "./catalog";
import { edgesOf, hardware, isKitchen, parts, sheetsOf } from "./engine";
import { DEMO_SET, type MaterialSet } from "./materials";
import type { Config, Quote } from "./types";

export const PRICING = {
  wasteFactor: 1.15, // board waste on nesting
  cutPerM: 0.55, // cutting service per metre
  edgeServicePerM: 0.7, // edge banding service per metre
  drillPerPart: 0.8, // CNC drilling per part
  designFee: 0.05, // share of production cost
  packaging: 0.03,
  transportBase: 95, // EUR NL delivery
  transportPerM3: 28,
  assembly: 0.12, // installation as share of production cost
  markup: 1.45, // commercial markup coefficient
  vat: VAT,
};

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Cost of one item. An estimate (no catalogue code) has only a price: its cost is that price without
 * VAT. A catalogue item without a cost means a public set was passed in: refuse to guess.
 */
function costOf(x: { sku?: string | null; cost?: number; price: number }, real: boolean): number {
  if (x.cost !== undefined) return x.cost;
  if (real && x.sku) throw new Error(`no cost for ${x.sku}`);
  return r2(x.price / (1 + VAT));
}

/** Removes every cost, so the set can be sent to a browser. */
export function publicMaterials(m: MaterialSet): MaterialSet {
  return JSON.parse(JSON.stringify(m, (k, v) => (k === "cost" ? undefined : v))) as MaterialSet;
}

/**
 * The client's price. Its lines are what the client buys (the furniture, delivery, installation);
 * the cost structure behind the furniture line is never returned.
 */
export function quote(c: Config, m: MaterialSet = DEMO_SET): Quote {
  const P = parts(c, m);
  let sheets = 0;
  for (const s of sheetsOf(c, m, P)) sheets += s.sheets.length * costOf(s.board ?? m.hdf, m.real);
  const edges = edgesOf(P, m);
  const edgeMetres = edges.reduce((a, e) => a + e.metres, 0);
  const edgeCost = edges.reduce((a, e) => a + e.metres * costOf({ sku: e.ref?.sku, cost: e.cost, price: e.price }, m.real), 0) + edgeMetres * PRICING.edgeServicePerM;
  let cut = 0;
  let drill = 0;
  for (const p of P) {
    cut += ((2 * (p.length + p.width)) / 1000) * p.qty;
    drill += p.qty;
  }
  const ops = cut * PRICING.cutPerM + drill * PRICING.drillPerPart;
  const hw = hardware(c, m).reduce((a, h) => a + h.qty * costOf(h, m.real), 0);
  const production = sheets + edgeCost + ops + hw;
  const design = production * PRICING.designFee;
  const packaging = production * PRICING.packaging;
  const commercial = (production + design + packaging) * (PRICING.markup - 1);
  const kitchen = isKitchen(c);
  const volume = ((c.width + (kitchen && c.wing ? c.wing.length : 0)) * (kitchen ? (c.upper === false ? 900 : 2170) : c.height) * c.depth) / 1e9;

  const lines = [
    { key: "furniture", amount: r2(production + design + packaging + commercial) },
    { key: "transport", amount: r2(PRICING.transportBase + volume * PRICING.transportPerM3) },
    { key: "assembly", amount: r2(production * PRICING.assembly + 60) },
  ];
  const net = r2(lines.reduce((a, l) => a + l.amount, 0));
  const vat = r2(net * PRICING.vat);
  return { lines, net, vat, total: r2(net + vat) };
}
