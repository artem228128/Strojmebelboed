// Lays the parts of one material out on its sheets: a guillotine cut, the way a panel saw works.
// Good enough to count sheets and draw a cutting map; the workshop's own software does the final run.

export interface PieceIn {
  id: number; // index of the part in the parts list
  length: number; // mm, along the grain
  width: number;
  qty: number;
}

export interface Placed {
  id: number;
  x: number; // mm from the sheet's trimmed corner
  y: number;
  w: number; // as placed, along the sheet length
  h: number;
  rotated: boolean;
}

export interface Sheet {
  placed: Placed[];
  used: number; // share of the usable area, 0..1
}

export const KERF = 4; // saw blade, mm
export const TRIM = 10; // trimmed off each sheet edge, mm

type Rect = { x: number; y: number; w: number; h: number };

type Order = (a: { l: number; w: number }, b: { l: number; w: number }) => number;
const ORDERS: Order[] = [
  (a, b) => b.l * b.w - a.l * a.w || b.l - a.l, // biggest first
  (a, b) => b.l - a.l || b.w - a.w, // longest first: long strips share a row
  (a, b) => b.w - a.w || b.l - a.l, // widest first
  (a, b) => Math.max(b.l, b.w) - Math.max(a.l, a.w) || b.l * b.w - a.l * a.w,
];

/**
 * Tries a few part orders and keeps the layout with the fewest sheets, leaving the biggest offcut on the last one.
 * @param grain keep the part's length along the sheet's length (wood and stone decors); plain colours may turn.
 */
export function nest(pieces: PieceIn[], sheetL: number, sheetW: number, grain: boolean): { sheets: Sheet[]; misfit: number[] } {
  let best: { sheets: Sheet[]; misfit: number[] } | null = null;
  for (const order of ORDERS) {
    const r = nestOnce(pieces, sheetL, sheetW, grain, order);
    const score = (x: { sheets: Sheet[] }) => x.sheets.length * 10 - (x.sheets[x.sheets.length - 1] ? 1 - x.sheets[x.sheets.length - 1].used : 0);
    if (!best || score(r) < score(best)) best = r;
  }
  return best!;
}

function nestOnce(pieces: PieceIn[], sheetL: number, sheetW: number, grain: boolean, order: Order): { sheets: Sheet[]; misfit: number[] } {
  const L = sheetL - 2 * TRIM;
  const W = sheetW - 2 * TRIM;
  const items: { id: number; l: number; w: number }[] = [];
  for (const p of pieces) for (let i = 0; i < p.qty; i++) items.push({ id: p.id, l: Math.round(p.length), w: Math.round(p.width) });
  items.sort(order);

  const sheets: { free: Rect[]; placed: Placed[] }[] = [];
  const misfit: number[] = [];

  const fits = (r: Rect, w: number, h: number) => w <= r.w && h <= r.h;
  const place = (s: { free: Rect[]; placed: Placed[] }, it: { id: number; l: number; w: number }) => {
    let best: { i: number; w: number; h: number; rot: boolean; score: number } | null = null;
    s.free.forEach((r, i) => {
      const tries: [number, number, boolean][] = [[it.l, it.w, false]];
      if (!grain) tries.push([it.w, it.l, true]);
      for (const [w, h, rot] of tries) {
        if (!fits(r, w, h)) continue;
        const score = Math.min(r.w - w, r.h - h); // best short-side fit
        if (!best || score < best.score) best = { i, w, h, rot, score };
      }
    });
    if (!best) return false;
    const { i, w, h, rot } = best as { i: number; w: number; h: number; rot: boolean };
    const r = s.free[i];
    s.placed.push({ id: it.id, x: r.x, y: r.y, w, h, rotated: rot });
    s.free.splice(i, 1);
    // Split along the longer leftover so big offcuts stay usable.
    const right: Rect = { x: r.x + w + KERF, y: r.y, w: r.w - w - KERF, h };
    const below: Rect = { x: r.x, y: r.y + h + KERF, w: r.w, h: r.h - h - KERF };
    if (r.w - w > r.h - h) {
      right.h = r.h;
      below.w = w;
    }
    for (const n of [right, below]) if (n.w > 30 && n.h > 30) s.free.push(n);
    return true;
  };

  for (const it of items) {
    const okSize = (it.l <= L && it.w <= W) || (!grain && it.w <= L && it.l <= W);
    if (!okSize) {
      misfit.push(it.id);
      continue;
    }
    if (!sheets.some((s) => place(s, it))) {
      const s = { free: [{ x: 0, y: 0, w: L, h: W }], placed: [] as Placed[] };
      place(s, it);
      sheets.push(s);
    }
  }
  return {
    sheets: sheets.map((s) => ({ placed: s.placed, used: s.placed.reduce((a, p) => a + p.w * p.h, 0) / (L * W) })),
    misfit: [...new Set(misfit)],
  };
}
