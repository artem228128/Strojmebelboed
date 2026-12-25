// What a design costs and what the client pays. Server only: costs, the markup and every other
// commercial number stay here. A browser gets the public price from POST /api/estimates.
import "server-only";
import { addDays, today } from "@/lib/dates";
import { cents, contribution, priceForMargin, priceWithMarkup } from "@/lib/pricing/money";
import { postcodeDigits, type Rules, type RulesVersion } from "@/lib/pricing/rules";
import { VAT } from "./catalog";
import { edgesOf, hardware, isKitchen, parts, sheetsOf } from "./engine";
import { DEMO_SET, type MaterialSet } from "./materials";
import type { Config, PriceLine, Quote, Service } from "./types";

/** The rules until the owner publishes a first version in the admin panel. */
export const DEFAULT_RULES: Rules = {
  method: "markup", markup: 45, margin: 30, fee: 0,
  cutPerM: 0.55, edgePerM: 0.7, drillPerPart: 0.8, waste: 15, design: 5, packaging: 3,
  transportBase: 95, transportPerM3: 28, assemblyShare: 12, assemblyBase: 60,
  minOrder: 0, minContribution: 0,
  uahPerEur: Number(process.env.UAH_PER_EUR ?? 48), catalogMarkup: Math.round((Number(process.env.CATALOG_MARKUP ?? 1) - 1) * 10000) / 100,
  validDays: 30, checkedUntil: null,
  zones: [],
};
export const DEFAULT_VERSION: RulesVersion = { rev: 0, rules: DEFAULT_RULES };

/**
 * Cost of one item, or null when it is unknown. An estimate (no catalogue code) has only a price: its
 * cost is that price without VAT. A catalogue item without a cost means a public set was passed in:
 * refuse to guess.
 */
export function costOf(x: { sku?: string | null; cost?: number; price: number }, real: boolean): number | null {
  if (x.cost !== undefined) return x.cost > 0 ? x.cost : null;
  if (real && x.sku) throw new Error(`no cost for ${x.sku}`);
  return cents(x.price / (1 + VAT));
}

/** Removes every cost, so the set can be sent to a browser. */
export function publicMaterials(m: MaterialSet): MaterialSet {
  return JSON.parse(JSON.stringify(m, (k, v) => (k === "cost" ? undefined : v))) as MaterialSet;
}

export interface Owner { cost: number; fee: number; contribution: number; share: number }
interface Work { key: string; production: number; design: boolean; volume: number; missing: string[]; exclusions?: string[] }

/** Turns production cost into the client's price: the same steps for furniture, fronts and anything else we make. */
export function priceWork(w: Work, v: RulesVersion, service: Service = {}): { quote: Quote; owner: Owner } {
  const r = v.rules;
  const missing = [...w.missing];
  const exclusions = [...(w.exclusions ?? [])];
  const pc = service.postcode?.trim() ? postcodeDigits(service.postcode) : null;
  const zone = pc === null ? undefined : r.zones.find((z) => pc >= z.from && pc <= z.to);
  // Without zones there is one tariff for the whole country. With zones, a postcode outside all of them is on request.
  const outside = !!service.postcode?.trim() && (pc === null || (r.zones.length > 0 && !zone));
  if (!service.postcode?.trim() && r.zones.length) exclusions.push("zone");

  const direct = w.production * (1 + (w.design ? r.design / 100 : 0) + r.packaging / 100);
  const net0 = r.method === "margin" ? priceForMargin(direct, r.margin / 100, r.fee / 100) : priceWithMarkup(direct, r.markup / 100);
  if (net0 === null) throw new Error("price rules: no price for this margin");
  const lines: PriceLine[] = [{ key: w.key, amount: net0 }];
  let cost = direct;

  if (outside || zone?.delivery === null) missing.push("delivery");
  else {
    const amount = cents(r.transportBase + w.volume * r.transportPerM3 + (zone?.delivery ?? 0));
    lines.push({ key: "transport", amount });
    cost += amount;
  }
  if (service.assembly === false) exclusions.push("assembly");
  else if (outside || zone?.assembly === null) missing.push("assembly");
  else {
    const amount = cents((w.production * r.assemblyShare) / 100 + r.assemblyBase + (zone?.assembly ?? 0));
    lines.push({ key: "assembly", amount });
    cost += amount;
  }
  const day = today();
  if (r.checkedUntil && r.checkedUntil < day) missing.push("prices");

  const sum = () => cents(lines.reduce((a, l) => a + l.amount, 0));
  if (sum() < r.minOrder) lines[0].amount = cents(lines[0].amount + r.minOrder - sum());
  const net = sum();
  const vat = cents(net * VAT);
  const left = contribution(net, cost, r.fee / 100);
  const until = addDays(day, r.validDays);
  return {
    quote: {
      status: missing.length ? "incomplete" : "estimate", lines, net, vat, total: cents(net + vat), missing, exclusions,
      validUntil: r.checkedUntil && r.checkedUntil < until ? r.checkedUntil : until, rules: v.rev,
    },
    owner: { cost: cents(cost), fee: left.commission, contribution: left.left, share: left.share },
  };
}

/** A design's price for the client, and what the owner sees behind it. */
export function priceDesign(c: Config, m: MaterialSet, v: RulesVersion, service?: Service) {
  const r = v.rules;
  const missing = new Set<string>();
  const take = (x: Parameters<typeof costOf>[0], qty: number) => {
    const u = costOf(x, m.real);
    if (u === null && qty > 0) missing.add("material");
    return (u ?? 0) * qty;
  };
  const P = parts(c, m);
  let production = 0;
  for (const s of sheetsOf(c, m, P)) production += take(s.board ?? m.hdf, s.sheets.length);
  for (const e of edgesOf(P, m)) production += take({ sku: e.ref?.sku, cost: e.cost, price: e.price }, e.metres) + e.metres * r.edgePerM;
  for (const p of P) production += p.qty * (((2 * (p.length + p.width)) / 1000) * r.cutPerM + r.drillPerPart);
  for (const h of hardware(c, m)) production += take(h, h.qty);
  const kitchen = isKitchen(c);
  const volume = ((c.width + (kitchen && c.wing ? c.wing.length : 0)) * (kitchen ? (c.upper === false ? 900 : 2170) : c.height) * c.depth) / 1e9;
  return priceWork({ key: "furniture", production, design: true, volume, missing: [...missing] }, v, service);
}

/**
 * The client's price. Its lines are what the client buys (the furniture, delivery, installation);
 * the cost structure behind the furniture line is never returned.
 */
export const quote = (c: Config, m: MaterialSet = DEMO_SET, v: RulesVersion = DEFAULT_VERSION, service?: Service): Quote => priceDesign(c, m, v, service).quote;
