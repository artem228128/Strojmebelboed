// Fronts for IKEA frames: what a client can list. Shared by the page and the server; no prices here.
import { z } from "zod";

export const SERIES = ["metod", "pax", "besta"] as const;
export type Series = (typeof SERIES)[number];
export const PARTS = ["door", "drawer", "panel", "filler", "plinth", "top"] as const;
export type FrontPart = (typeof PARTS)[number];
export const SIDES = ["left", "right"] as const;
export const OPENINGS = ["handle", "push"] as const;
export type Opening = (typeof OPENINGS)[number];

/** Parts that are drilled for the frame's own hinges or runners. */
export const isDrilled = (p: FrontPart) => p === "door" || p === "drawer";

// Nominal front sizes per series, width × height in mm. A nominal size is what the frame is called, not
// the finished size of the front: that comes from the workshop's reference.
export const SIZES: Record<Series, Partial<Record<FrontPart, { w: number[]; h: number[] }>>> = {
  metod: { door: { w: [200, 300, 400, 600], h: [400, 600, 800, 1000, 1200, 1400] }, drawer: { w: [400, 600, 800], h: [100, 200, 400] } },
  pax: { door: { w: [250, 500], h: [1950, 2290] } },
  besta: { door: { w: [600], h: [380, 640] }, drawer: { w: [600], h: [260] } },
};
export const partsOf = (s: Series) => PARTS.filter((p) => !isDrilled(p) || SIZES[s][p]);
/** A size of the series itself. Any other door or drawer needs its own drawing. */
export const isStandard = (r: Pick<Row, "series" | "part" | "w" | "h">) => {
  const z = SIZES[r.series][r.part];
  return !!z && z.w.includes(r.w) && z.h.includes(r.h);
};

export const RowBody = z.object({
  id: z.string().min(1).max(40),
  series: z.enum(SERIES),
  part: z.enum(PARTS),
  w: z.number().int().min(20).max(4000),
  h: z.number().int().min(20).max(4000),
  side: z.enum(SIDES).nullable(),
  opening: z.enum(OPENINGS),
  module: z.string().trim().max(60),
  qty: z.number().int().min(1).max(99),
});
export type Row = z.infer<typeof RowBody>;
export const IkeaBody = z.object({ decor: z.string().max(40), rows: z.array(RowBody).min(1).max(60), assembly: z.boolean() });
export type IkeaList = z.infer<typeof IkeaBody>;

/** One line of the workshop's reference: which finished size and drilling belong to a nominal front. */
export interface Reference { id: string; series: Series; part: FrontPart; nominal_w: number; nominal_h: number; opening: Opening; width: number; height: number; module: string | null; template: string; source: string }

/**
 * ready: size known, nothing left to look up. check: priced at the nominal size, we still confirm the
 * finished size and drilling. manual: no price, needs its own drawing.
 */
export type RowStatus = "ready" | "check" | "manual";
export type RowWhy = "reference" | "noReference" | "ambiguous" | "size" | "tooBig" | null;
export interface RowResult { id: string; status: RowStatus; why: RowWhy; width: number; height: number; reference: string | null }

/** Finds the one reference for a row. Only the same series, part, size and opening count; nothing is borrowed from another series. */
export function matchRow(r: Row, refs: Reference[], sheet: { L: number; W: number; grain: boolean }): RowResult {
  const out = (status: RowStatus, why: RowWhy, ref?: Reference): RowResult => ({ id: r.id, status, why, width: ref?.width ?? r.w, height: ref?.height ?? r.h, reference: ref?.id ?? null });
  const fits = (w: number, h: number) => (h <= sheet.L - 20 && w <= sheet.W - 20) || (!sheet.grain && w <= sheet.L - 20 && h <= sheet.W - 20);
  // Plinths and tops run with the length of the board.
  const flat = r.part === "plinth" || r.part === "top";
  const [fw, fh] = flat ? [Math.min(r.w, r.h), Math.max(r.w, r.h)] : [r.w, r.h];
  if (!fits(fw, fh)) return out("manual", "tooBig");
  if (!isDrilled(r.part)) return out("ready", null);
  if (!isStandard(r)) return out("manual", "size");
  const code = r.module.trim().toLowerCase();
  const hits = refs.filter((x) => x.series === r.series && x.part === r.part && x.nominal_w === r.w && x.nominal_h === r.h && x.opening === r.opening && (!x.module || x.module.trim().toLowerCase() === code));
  // A reference for exactly this module beats the general one.
  const exact = hits.filter((x) => x.module);
  const pool = exact.length ? exact : hits;
  if (pool.length === 1) return out("ready", "reference", pool[0]);
  return out("check", pool.length ? "ambiguous" : "noReference");
}

export interface FrontGroup { key: string; series: Series; part: FrontPart; width: number; height: number; side: Row["side"]; opening: Opening; reference: string | null; status: RowStatus; qty: number; rows: string[] }
/** Identical fronts together for the workshop. Left and right stay apart, and every group knows its rows. */
export function groupRows(rows: Row[], results: RowResult[]): FrontGroup[] {
  const out = new Map<string, FrontGroup>();
  rows.forEach((r, i) => {
    const x = results[i];
    const side = r.part === "door" ? r.side : null;
    const key = [r.series, r.part, x.width, x.height, side, isDrilled(r.part) ? r.opening : "", x.reference, x.status].join("|");
    const g = out.get(key);
    if (g) {
      g.qty += r.qty;
      g.rows.push(r.id);
    } else out.set(key, { key, series: r.series, part: r.part, width: x.width, height: x.height, side, opening: r.opening, reference: x.reference, status: x.status, qty: r.qty, rows: [r.id] });
  });
  return [...out.values()];
}
