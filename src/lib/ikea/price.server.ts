import "server-only";
import { costOf, priceWork } from "@/lib/configurator/pricing.server";
import { boardById, type MaterialSet } from "@/lib/configurator/materials";
import type { Quote, Service } from "@/lib/configurator/types";
import type { RulesVersion } from "@/lib/pricing/rules";
import { groupRows, matchRow, type FrontGroup, type IkeaList, type Reference, type RowResult } from "./model";

export interface IkeaResult { rows: RowResult[]; groups: FrontGroup[]; quote: Quote | null; board: { sku: string; name: string } }

/** Checks a list of fronts and prices the rows that can be priced. */
export function priceIkea(list: IkeaList, m: MaterialSet, refs: Reference[], v: RulesVersion, service: Service): IkeaResult {
  const r = v.rules;
  const wanted = boardById(m, list.decor);
  const b = wanted.usage.includes("front") ? wanted : m.boards.find((x) => x.usage.includes("front"))!;
  const rows = list.rows.map((x) => matchRow(x, refs, { L: b.L, W: b.W, grain: b.group !== "uni" }));
  const board = costOf(b, m.real);
  const edge = b.edge?.front ?? b.edge?.body;
  const perEdge = costOf({ sku: edge?.sku, cost: edge?.cost, price: edge?.price ?? m.edgeFallback.price }, m.real);
  let production = 0;
  let volume = 0;
  let priced = 0;
  list.rows.forEach((row, i) => {
    const x = rows[i];
    if (x.status === "manual") return;
    const area = (x.width * x.height) / 1e6;
    const around = (2 * (x.width + x.height)) / 1000;
    const one = (area * (1 + r.waste / 100) * (board ?? 0)) / ((b.L * b.W) / 1e6) + around * (1.1 * (perEdge ?? 0) + r.edgePerM + r.cutPerM) + r.drillPerPart;
    production += one * row.qty;
    volume += area * (b.T / 1000) * row.qty;
    priced += row.qty;
  });
  const missing = [...(board === null || perEdge === null ? ["material"] : []), ...(rows.some((x) => x.status === "manual") ? ["rows"] : [])];
  // Nothing to price: no total of zero, no delivery charge on its own.
  const quote = priced ? priceWork({ key: "fronts", production, design: false, volume, missing, exclusions: rows.some((x) => x.status === "check") ? ["check"] : [] }, v, { ...service, assembly: list.assembly }).quote : null;
  return { rows, groups: groupRows(list.rows, rows), quote, board: { sku: b.sku, name: b.name } };
}
