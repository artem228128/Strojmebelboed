import { PRICING } from "./catalog";
import { DEMO_SET, SLOTS, boardById, resolveBoardId, runnerFamily, type Board, type HwOption, type MaterialSet, type Slot } from "./materials";
import { nest, type Sheet } from "./nesting";
import type { Config, FillType, FurnitureType, HardwareItem, Issue, Part, Quote, Section } from "./types";

export const T = 18; // board thickness, mm
export const BACK_T = 4; // HDF back panel
export const PLINTH_H = 100;
export const DOOR_GAP = 3;
export const MAX_BOARD = 2780; // usable length of a 2800×2070 board
export const MAX_HINGED_LEAF = 650;
export const DRAWER_H = 180;

export const LIMITS = {
  width: [400, 4000],
  height: [400, 2800],
  depth: [300, 700],
  sections: [1, 8],
  shelves: [0, 10],
  drawers: [0, 8],
} as const;

export const FILLS: FillType[] = ["shelves", "rod", "rod_shelf", "drawers", "drawers_shelves", "open"];
/** Base-unit fills of a kitchen: a cupboard, a drawer stack, the sink, the oven with a drawer under it, an open niche. */
export const KITCHEN_FILLS: FillType[] = ["shelves", "drawers", "sink", "oven", "open", "tall_oven", "tall_fridge"];
const ALL_FILLS: FillType[] = [...FILLS, "sink", "oven", "tall_oven", "tall_fridge"];
/** Tall units of a kitchen: floor to the top of the wall cabinets, for a built-in oven or fridge. */
export const isTall = (f: FillType) => f === "tall_oven" || f === "tall_fridge";
/** Fills with fixed insides: no shelf or drawer count to set. */
export const FIXED_FILLS: FillType[] = ["open", "rod", "drawers", "sink", "oven", "tall_oven", "tall_fridge"];

/**
 * Kitchen sizes (mm): base units with plinth, worktop, wall units and where they hang. Tall units reach
 * the top of the wall units; the oven unit has two drawers under the oven, the fridge unit a niche for a
 * built-in fridge of up to 1780 mm, each with a cupboard above.
 */
export const KITCHEN = {
  baseH: 860, worktopT: 38, worktopD: 600, wallH: 720, wallD: 320, wallBottom: 1450, oven: 595,
  tallH: 2170, tallDrawers: 700, fridge: 1780, niche: 560,
} as const;

export const DEFAULT_CONFIG: Config = {
  type: "wardrobe",
  width: 2400,
  height: 2400,
  depth: 600,
  sections: [
    { fill: "rod_shelf", shelves: 2, drawers: 0 },
    { fill: "drawers_shelves", shelves: 4, drawers: 3 },
    { fill: "rod", shelves: 0, drawers: 0 },
  ],
  doors: "hinged",
  bodyDecor: "white-w980",
  frontDecor: "oak-halifax",
  handle: "push",
  plinth: true,
  lighting: true,
};

/** Units hung on the wall: no plinth, hangers instead of legs, shown at this height above the floor (mm). */
export const WALL_MOUNT: Partial<Record<FurnitureType, number>> = { wallcab: 1450, wallshelf: 1300 };
export const isWall = (c: Pick<Config, "type">) => c.type in WALL_MOUNT;

export const PRESETS: Record<string, Config> = {
  wardrobe: DEFAULT_CONFIG,
  sideboard: {
    type: "sideboard",
    width: 1800,
    height: 800,
    depth: 450,
    sections: [
      { fill: "shelves", shelves: 1, drawers: 0 },
      { fill: "drawers", shelves: 0, drawers: 3 },
      { fill: "shelves", shelves: 1, drawers: 0 },
    ],
    doors: "hinged",
    bodyDecor: "walnut-lincoln",
    frontDecor: "walnut-lincoln",
    handle: "push",
    plinth: true,
    lighting: false,
  },
  bookcase: {
    type: "bookcase",
    width: 1600,
    height: 2200,
    depth: 350,
    sections: [
      { fill: "shelves", shelves: 5, drawers: 0 },
      { fill: "shelves", shelves: 5, drawers: 0 },
    ],
    doors: "none",
    bodyDecor: "oak-gladstone",
    frontDecor: "oak-gladstone",
    handle: "push",
    plinth: true,
    lighting: true,
  },
  tvunit: {
    type: "tvunit", width: 2000, height: 500, depth: 420,
    sections: [{ fill: "open", shelves: 0, drawers: 0 }, { fill: "drawers", shelves: 0, drawers: 2 }, { fill: "drawers", shelves: 0, drawers: 2 }, { fill: "open", shelves: 0, drawers: 0 }],
    doors: "none", bodyDecor: "white-w980", frontDecor: "oak-halifax", handle: "gola", plinth: false, lighting: true,
  },
  shoe: {
    type: "shoe", width: 1000, height: 1000, depth: 350,
    sections: [{ fill: "shelves", shelves: 3, drawers: 0 }, { fill: "shelves", shelves: 3, drawers: 0 }],
    doors: "hinged", bodyDecor: "white-w980", frontDecor: "oak-halifax", handle: "bar", plinth: true, lighting: false,
  },
  hallway: {
    type: "hallway", width: 1600, height: 2300, depth: 550,
    sections: [{ fill: "rod_shelf", shelves: 1, drawers: 0 }, { fill: "drawers_shelves", shelves: 4, drawers: 2 }],
    doors: "none", bodyDecor: "white-w980", frontDecor: "oak-halifax", handle: "bar", plinth: true, lighting: true,
  },
  wallcab: {
    type: "wallcab", width: 1200, height: 700, depth: 320,
    sections: [{ fill: "shelves", shelves: 1, drawers: 0 }, { fill: "shelves", shelves: 1, drawers: 0 }],
    doors: "hinged", bodyDecor: "white-w980", frontDecor: "oak-halifax", handle: "push", plinth: false, lighting: true,
  },
  kitchen: {
    type: "kitchen", width: 2400, height: 860, depth: 560,
    sections: [{ fill: "drawers", shelves: 0, drawers: 3 }, { fill: "sink", shelves: 0, drawers: 0 }, { fill: "oven", shelves: 0, drawers: 1 }, { fill: "shelves", shelves: 1, drawers: 0 }],
    doors: "hinged", bodyDecor: "white-w980", frontDecor: "oak-halifax", handle: "bar", plinth: true, lighting: true, upper: true,
  },
  wallshelf: {
    type: "wallshelf", width: 1200, height: 400, depth: 300,
    sections: [{ fill: "open", shelves: 0, drawers: 0 }, { fill: "open", shelves: 0, drawers: 0 }, { fill: "open", shelves: 0, drawers: 0 }],
    doors: "none", bodyDecor: "oak-halifax", frontDecor: "oak-halifax", handle: "push", plinth: false, lighting: false,
  },
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The boards a fresh design starts with: a white carcass and an oak front that are in stock. */
export function defaultBoards(m: MaterialSet) {
  const pick = (usage: "body" | "front", codes: string[], test: (b: Board) => boolean) =>
    m.boards.find((b) => b.code && codes.includes(b.code) && b.usage.includes(usage) && b.inStock && b.edge) ??
    m.boards.find((b) => b.usage.includes(usage) && b.inStock && b.edge && test(b)) ??
    m.boards.find((b) => b.usage.includes(usage))!;
  return {
    body: pick("body", ["W980", "0110", "8681", "W1000"], (b) => b.shade === "Білий"),
    front: pick("front", ["H3303", "H1180", "H3309", "K355", "H1145"], (b) => b.group === "wood"),
  };
}

/** Bring any (e.g. AI-generated) config into the allowed numeric ranges and known ids. */
export function normalizeConfig(c: Partial<Config>, m: MaterialSet = DEMO_SET): Config {
  const base = PRESETS[c.type ?? "wardrobe"] ?? DEFAULT_CONFIG;
  const sections = (c.sections?.length ? c.sections : base.sections)
    .slice(0, LIMITS.sections[1])
    .map((s: Partial<Section>) => ({
      fill: ALL_FILLS.includes(s.fill as FillType) ? (s.fill as FillType) : "shelves",
      shelves: Math.round(clamp(Number(s.shelves ?? 0), ...LIMITS.shelves)),
      drawers: Math.round(clamp(Number(s.drawers ?? 0), ...LIMITS.drawers)),
    }));
  const def = defaultBoards(m);
  // Without the catalogue loaded, a catalogue id is kept as it is.
  const keep = (id: unknown) => (!m.real && typeof id === "string" && /^\d{1,9}$/.test(id) ? id : undefined);
  const board = (id: string | undefined, usage: "body" | "front", fallback: string, demo: string) =>
    resolveBoardId(m, id, usage) ?? keep(id) ?? resolveBoardId(m, demo, usage) ?? fallback;
  const hw: Partial<Record<string, string>> = {};
  for (const k of SLOTS) {
    const v = c.hw?.[k];
    if (typeof v === "string" && v.length < 200) hw[k] = v;
  }
  const type = c.type && c.type in PRESETS ? c.type : base.type;
  const kitchen = type === "kitchen";
  if (!kitchen) for (const s of sections) if (isTall(s.fill) || s.fill === "sink" || s.fill === "oven") s.fill = "shelves";
  const run = (r: { length?: unknown; sections?: Partial<Section>[] }) => ({
    length: Math.round(clamp(Number(r.length) || 1800, 1200, 4000)),
    sections: (r.sections ?? []).slice(0, LIMITS.sections[1]).map((s: Partial<Section>) => ({
      fill: KITCHEN_FILLS.includes(s.fill as FillType) ? (s.fill as FillType) : "shelves",
      shelves: Math.round(clamp(Number(s.shelves ?? 0), ...LIMITS.shelves)),
      drawers: Math.round(clamp(Number(s.drawers ?? 0), ...LIMITS.drawers)),
    })),
  });
  return {
    type,
    width: Math.round(clamp(Number(c.width ?? base.width), ...LIMITS.width)),
    height: kitchen ? KITCHEN.baseH : Math.round(clamp(Number(c.height ?? base.height), ...LIMITS.height)),
    depth: Math.round(kitchen ? clamp(Number(c.depth ?? base.depth), 500, 650) : clamp(Number(c.depth ?? base.depth), ...LIMITS.depth)),
    sections,
    doors: kitchen ? "hinged" : c.doors && ["hinged", "sliding", "none"].includes(c.doors) ? c.doors : base.doors,
    bodyDecor: board(c.bodyDecor, "body", def.body.sku, base.bodyDecor),
    frontDecor: board(c.frontDecor, "front", def.front.sku, base.frontDecor),
    handle: c.handle && ["bar", "knob", "gola", "push"].includes(c.handle) ? c.handle : base.handle,
    plinth: kitchen ? true : c.type && c.type in WALL_MOUNT ? false : (c.plinth ?? base.plinth),
    lighting: c.lighting ?? base.lighting,
    ...(kitchen ? { upper: c.upper ?? true } : {}),
    ...(kitchen && c.wing?.sections?.length
      ? { wing: { side: c.wing2?.sections?.length || c.wing.side !== "right" ? ("left" as const) : ("right" as const), ...run(c.wing) } }
      : {}),
    // A U-shaped kitchen needs a unit at each end of the main run for the two corners.
    ...(kitchen && c.wing?.sections?.length && c.wing2?.sections?.length && sections.length >= 2 ? { wing2: run(c.wing2) } : {}),
    hw,
  };
}

// ---------- geometry ----------

export interface SectionLayout {
  x0: number; // inner left x (mm from carcass left)
  width: number; // inner width
  shelves: number[]; // y of shelf bottom (from inner bottom)
  rod: number | null;
  drawers: { y: number; h: number }[];
  drawerFronts: boolean; // drawers have own visible fronts (no door in front)
  doors: { y: number; h: number }[]; // tall units: their own fronts, from the carcass bottom
  appliance: { y: number; h: number } | null; // tall units: the oven or fridge, from the carcass bottom
}

export interface Layout {
  plinthH: number;
  carcassH: number;
  innerH: number;
  sections: SectionLayout[];
  leaves: { x: number; w: number; h: number; y: number; z: number }[]; // doors
}

function fillLayout(s: Section, innerH: number) {
  const shelves: number[] = [];
  let rod: number | null = null;
  const drawers: { y: number; h: number }[] = [];
  // Fronts of tall units (y and h from the carcass bottom, outer), and where the appliance sits.
  const doors: { y: number; h: number }[] = [];
  let appliance: { y: number; h: number } | null = null;
  const spread = (from: number, to: number, n: number) => {
    for (let i = 1; i <= n; i++) shelves.push(from + ((to - from) * i) / (n + 1) - T / 2);
  };
  switch (s.fill) {
    case "sink":
      break;
    case "oven":
      drawers.push({ y: 0, h: Math.max(100, innerH - KITCHEN.oven) });
      break;
    case "tall_oven": {
      // Two drawers, a shelf the oven stands on, the oven, a shelf over it, a cupboard to the top.
      const z = KITCHEN.tallDrawers;
      drawers.push({ y: 0, h: z / 2 }, { y: z / 2, h: z / 2 });
      const ovenY = z + T;
      shelves.push(z, ovenY + KITCHEN.oven);
      const cupY = ovenY + KITCHEN.oven + T;
      if (s.shelves > 0) spread(cupY, innerH, Math.min(s.shelves, 2));
      appliance = { y: T + ovenY, h: KITCHEN.oven };
      const doorY = T + cupY;
      doors.push({ y: doorY, h: innerH + 2 * T - doorY });
      break;
    }
    case "tall_fridge": {
      // A niche for a built-in fridge, a shelf over it and a cupboard to the top: a door for each.
      const top = Math.min(KITCHEN.fridge, innerH - 200);
      shelves.push(top);
      appliance = { y: T, h: top };
      const split = T + top + T / 2;
      doors.push({ y: 0, h: split }, { y: split, h: innerH + 2 * T - split });
      break;
    }
    case "shelves":
      spread(0, innerH, s.shelves);
      break;
    case "rod": {
      const top = innerH - 320;
      shelves.push(top);
      rod = top - 70;
      break;
    }
    case "rod_shelf": {
      const top = innerH - 320;
      shelves.push(top);
      rod = top - 70;
      const lowZone = Math.min(innerH * 0.4, top - 1000);
      if (lowZone > 200) {
        spread(0, lowZone, Math.max(0, s.shelves - 1));
        shelves.push(lowZone);
      }
      break;
    }
    case "drawers":
    case "drawers_shelves": {
      const n = Math.max(1, s.drawers);
      const h = s.fill === "drawers" ? innerH / n : DRAWER_H;
      for (let i = 0; i < n; i++) drawers.push({ y: i * h, h });
      if (s.fill === "drawers_shelves") {
        const top = n * h;
        shelves.push(top);
        spread(top + T, innerH, Math.max(0, s.shelves - 1));
      }
      break;
    }
    case "open":
      break;
  }
  return { shelves: shelves.filter((y) => y > 0 && y < innerH - T), rod, drawers, doors, appliance };
}

export function layout(c: Config): Layout {
  const plinthH = c.plinth ? PLINTH_H : 0;
  const carcassH = c.height - plinthH;
  const innerH = carcassH - 2 * T;
  const n = c.sections.length;
  const innerW = (c.width - (n + 1) * T) / n;
  const sections: SectionLayout[] = c.sections.map((s, i) => ({
    x0: T + i * (innerW + T),
    width: innerW,
    ...fillLayout(s, innerH),
    drawerFronts: (s.fill === "drawers" || s.fill === "oven" || s.fill === "tall_oven") && c.doors !== "sliding",
  }));

  const leaves: Layout["leaves"] = [];
  if (c.doors === "hinged") {
    c.sections.forEach((s, i) => {
      if (s.fill === "drawers" || s.fill === "oven") return; // drawer fronts (and the oven) instead
      const sx = i * (innerW + T);
      const outerW = innerW + 2 * T;
      const count = outerW > MAX_HINGED_LEAF ? 2 : 1;
      const w = outerW / count - DOOR_GAP;
      const fronts = sections[i].doors.length ? sections[i].doors : [{ y: 0, h: carcassH }];
      for (const f of fronts)
        for (let k = 0; k < count; k++)
          leaves.push({ x: sx + k * (outerW / count) + DOOR_GAP / 2, w, h: f.h - DOOR_GAP, y: plinthH + f.y + DOOR_GAP / 2, z: c.depth });
    });
  } else if (c.doors === "sliding") {
    const count = clamp(Math.round(c.width / 900), 2, 4);
    const overlap = 30;
    const w = (c.width + overlap * (count - 1)) / count;
    for (let k = 0; k < count; k++)
      leaves.push({ x: k * (w - overlap), w, h: carcassH - 2, y: plinthH + 1, z: c.depth + (k % 2 === 0 ? 40 : 0) });
  }
  return { plinthH, carcassH, innerH, sections, leaves };
}

// ---------- validation ----------

function carcassValidate(c: Config, m: MaterialSet, offset = 0): Issue[] {
  const issues: Issue[] = [];
  const L = layout(c);
  const err = (code: string, params?: Issue["params"]) => issues.push({ level: "error", code, params });
  const warn = (code: string, params?: Issue["params"]) => issues.push({ level: "warning", code, params });

  if (L.carcassH > MAX_BOARD) err("panelTooLong", { max: MAX_BOARD });
  if (c.width > MAX_BOARD && c.sections.length < 2) err("topTooLong", { max: MAX_BOARD });
  L.sections.forEach((s, i) => {
    const idx = offset + i + 1;
    if (isTall(c.sections[i].fill) && s.width < KITCHEN.niche) err("nicheTooNarrow", { section: idx, w: Math.round(s.width), min: KITCHEN.niche });
    if (s.width < 250) err("sectionTooNarrow", { section: idx, w: Math.round(s.width) });
    if (s.width > 1000) err("sectionTooWide", { section: idx, w: Math.round(s.width) });
    else if (s.width > 800 && s.shelves.length > 0) warn("shelfSag", { section: idx, w: Math.round(s.width) });
    const f = c.sections[i].fill;
    if ((f === "rod" || f === "rod_shelf") && c.depth < 520) err("rodDepth", { section: idx });
    if ((f === "rod" || f === "rod_shelf") && L.innerH < 1300) err("rodHeight", { section: idx });
    if (s.drawers.length && s.drawers.reduce((a, d) => a + d.h, 0) > L.innerH) err("drawersDontFit", { section: idx });
    if (s.drawers.some((d) => d.h < 100)) err("drawerTooLow", { section: idx });
    if (c.doors === "sliding" && s.drawers.length && c.depth < 550) warn("slidingDrawers", { section: idx });
  });
  if (c.doors === "sliding") {
    if (c.depth < 500) err("slidingDepth");
    if (c.width < 1000) err("slidingWidth");
    if (c.handle === "gola") err("golaSliding");
  }
  if (c.doors === "hinged" && L.carcassH > 2400) warn("tallDoor");
  if ((c.type === "wardrobe" || c.type === "hallway") && c.depth < 450) warn("shallowWardrobe");
  if (c.height / c.depth > 6 && c.height > 1800) warn("wallFixing");
  const P = parts(c, m);
  for (const s of sheetsOf(c, m, P))
    for (const i of s.misfit) err("partTooBig", { part: P[i].name, l: Math.round(P[i].length), w: Math.round(P[i].width), sl: s.L, sw: s.W });
  for (const id of [c.bodyDecor, c.frontDecor]) {
    const b = boardById(m, id);
    if (m.real && !b.inStock) warn("boardOnOrder", { board: b.name });
  }
  return issues;
}

// ---------- specification ----------

const piece = (p: Omit<Part, "edge">): Part => ({ ...p, edge: (p.edgeL * p.length + p.edgeW * p.width) / 1000 });

/** offset: how many units come before this carcass, so section numbers match the units the customer sees. */
function carcassParts(c: Config, m: MaterialSet, offset = 0): Part[] {
  const L = layout(c);
  const D = c.depth - BACK_T;
  const innerD = c.doors === "sliding" ? D - 100 : D;
  const out: Part[] = [];
  const add = (p: Omit<Part, "edge">) => p.qty > 0 && out.push(piece(p));
  const n = c.sections.length;
  const bt = boardById(m, c.bodyDecor).T;
  const ft = boardById(m, c.frontDecor).T;

  add({ name: "Side panel", material: c.bodyDecor, length: L.carcassH, width: D, thickness: bt, qty: n + 1, edgeL: 1, edgeW: 0 });
  L.sections.forEach((s, i) => {
    const w = Math.round(s.width);
    add({ name: `Top / bottom S${offset + i + 1}`, material: c.bodyDecor, length: w, width: D, thickness: bt, qty: 2, edgeL: 1, edgeW: 0 });
    if (s.shelves.length)
      add({ name: `Shelf S${offset + i + 1}`, material: c.bodyDecor, length: w - 2, width: innerD - 20, thickness: bt, qty: s.shelves.length, edgeL: 1, edgeW: 0 });
    if (s.drawers.length) {
      const boxW = w - 26;
      const boxD = drawerDepth(innerD);
      const sideH = Math.max(80, Math.min(s.drawers[0].h - 60, 160));
      add({ name: `Drawer side S${offset + i + 1}`, material: c.bodyDecor, length: boxD, width: sideH, thickness: bt, qty: 2 * s.drawers.length, edgeL: 1, edgeW: 0 });
      add({ name: `Drawer front/back S${offset + i + 1}`, material: c.bodyDecor, length: boxW - 2 * bt, width: sideH, thickness: bt, qty: 2 * s.drawers.length, edgeL: 1, edgeW: 0 });
      add({ name: `Drawer bottom S${offset + i + 1}`, material: "hdf", length: boxW, width: boxD, thickness: BACK_T, qty: s.drawers.length, edgeL: 0, edgeW: 0 });
      if (s.drawerFronts)
        add({ name: `Drawer face S${offset + i + 1}`, material: c.frontDecor, length: w + 2 * T - DOOR_GAP, width: Math.round(s.drawers[0].h + (2 * T) / s.drawers.length - DOOR_GAP), thickness: ft, qty: s.drawers.length, edgeL: 2, edgeW: 2, front: true });
    }
  });
  // One back panel per section, joined on the partitions: a whole-width back would not fit an HDF sheet.
  const backs = new Map<number, number>();
  for (const s of L.sections) {
    const w = Math.round(s.width + T - 4);
    backs.set(w, (backs.get(w) ?? 0) + 1);
  }
  for (const [w, qty] of backs) add({ name: "Back panel", material: "hdf", length: L.carcassH - 4, width: w, thickness: BACK_T, qty, edgeL: 0, edgeW: 0 });
  if (c.plinth) {
    const pieces = Math.ceil(c.width / MAX_BOARD);
    add({ name: "Plinth board", material: c.bodyDecor, length: Math.ceil(c.width / pieces), width: PLINTH_H - 10, thickness: bt, qty: pieces, edgeL: 1, edgeW: 0 });
  }
  const leafGroups = new Map<string, { w: number; h: number; qty: number }>();
  L.leaves.forEach((l) => {
    const k = `${Math.round(l.w)}x${Math.round(l.h)}`;
    const g = leafGroups.get(k) ?? { w: Math.round(l.w), h: Math.round(l.h), qty: 0 };
    g.qty++;
    leafGroups.set(k, g);
  });
  leafGroups.forEach((g) =>
    add({ name: c.doors === "sliding" ? "Sliding door leaf" : "Door", material: c.frontDecor, length: g.h, width: g.w, thickness: ft, qty: g.qty, edgeL: 2, edgeW: 2, front: true }),
  );
  return out;
}

const drawerDepth = (innerD: number) => Math.min(innerD - 30, 500);

// ---------- hardware ----------

const best = (opts: HwOption[]) => opts[0];

/** The product chosen for a slot, or the default (the catalogue lists in stock first, then cheapest). */
export function pick(m: MaterialSet, c: Config, slot: Slot): HwOption {
  const opts = m.hw[slot];
  return opts.find((o) => o.sku && o.sku === c.hw?.[slot]) ?? best(opts);
}

/** Runner product lines with the lengths each comes in. */
export function runnerLines(m: MaterialSet) {
  const lines = new Map<string, HwOption[]>();
  for (const o of m.hw.runner) {
    if (!o.len) continue;
    const k = runnerFamily(o);
    lines.set(k, [...(lines.get(k) ?? []), o]);
  }
  return [...lines.entries()]
    .map(([name, opts]) => ({ name, opts: opts.sort((a, b) => (a.len ?? 0) - (b.len ?? 0)), inStock: opts.filter((o) => o.inStock).length }))
    .sort((a, b) => b.inStock - a.inStock || b.opts.length - a.opts.length);
}

function runnerFor(m: MaterialSet, c: Config, depth: number): HwOption {
  const lines = runnerLines(m);
  if (!lines.length) return best(m.hw.runner);
  const line = lines.find((l) => l.name === c.hw?.runner) ?? lines[0];
  const fit = line.opts.filter((o) => (o.len ?? 0) <= depth);
  return fit[fit.length - 1] ?? line.opts[0];
}

function carcassHardware(c: Config, m: MaterialSet): HardwareItem[] {
  const L = layout(c);
  const items: HardwareItem[] = [];
  const push = (slot: Slot, o: HwOption, qty: number) => {
    if (!(qty > 0)) return;
    const existing = items.find((x) => x.id === slot && x.sku === o.sku && x.name === o.name);
    if (existing) existing.qty += qty;
    else items.push({ id: slot, sku: o.sku, name: o.name, qty, unit: o.unit, unitPrice: o.cost, price: o.price, image: o.image });
  };
  /** Metres of a profile or rail: by the metre, or whole bars of the length it is sold in. */
  const run = (slot: Slot, metres: number) => {
    const o = pick(m, c, slot);
    if (metres <= 0) return;
    if (o.unit === "м.п." || !o.len) push(slot, o, Math.ceil(metres * 10) / 10);
    else push(slot, o, Math.ceil((metres * 1000) / o.len));
  };
  const each = (slot: Slot, qty: number) => push(slot, pick(m, c, slot), Math.ceil(qty));

  const hingesPerLeaf = (h: number) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);
  if (c.doors === "hinged") each("hinge", L.leaves.reduce((a, l) => a + hingesPerLeaf(l.h), 0));
  if (c.doors === "sliding") {
    run("track", (c.width / 1000) * 2);
    each("rollers", L.leaves.length);
  }
  const innerD = c.doors === "sliding" ? c.depth - BACK_T - 100 : c.depth - BACK_T;
  for (const s of L.sections) for (let k = 0; k < s.drawers.length; k++) push("runner", runnerFor(m, c, drawerDepth(innerD)), 1);
  run("rod", L.sections.reduce((a, s) => a + (s.rod !== null ? s.width / 1000 : 0), 0));
  each("pin", 4 * L.sections.reduce((a, s) => a + s.shelves.length, 0));
  each("screw", 4 * parts(c, m).reduce((a, p) => a + (p.material === "hdf" ? 0 : p.qty), 0));
  if (c.plinth) each("leg", (Math.ceil(c.width / 600) + 1) * 2);
  if (isWall(c)) each("hanger", Math.max(1, Math.ceil(c.width / 1000)));
  if (c.lighting) {
    const metres = L.sections.reduce((a, s) => a + (s.width - 60) / 1000, 0);
    run("ledStrip", metres);
    run("ledProfile", metres);
  }

  const fronts = L.leaves.length + L.sections.reduce((a, s) => a + (s.drawerFronts ? s.drawers.length : 0), 0);
  if (fronts > 0) {
    if (c.handle === "gola") run("gola", c.width / 1000);
    else if (c.handle === "push") {
      if (c.doors !== "sliding") each("push", fronts);
    } else each(c.handle, c.doors === "sliding" ? L.leaves.length : fronts);
  }
  return items;
}


// ---------- kitchen ----------
// A kitchen is one or more runs of units: the main run on the back wall and, in an L- or U-shaped kitchen,
// side runs along the side walls. A run is base units on a plinth under one worktop, tall units (oven,
// fridge) standing between them, and wall units above. Above the hob and the tall units the wall row
// leaves a gap, so the wall units come in pieces.

export type Side = "left" | "right";
export interface Wing { side: Side; length: number; sections: Section[] }

/** The side runs: none (straight), one (L-shaped) or two (U-shaped, left then right). */
export function wingsOf(c: Config): Wing[] {
  if (c.type !== "kitchen" || !c.wing?.sections.length) return [];
  if (c.wing2?.sections.length && c.sections.length >= 2)
    return [{ side: "left", length: c.wing.length, sections: c.wing.sections }, { side: "right", length: c.wing2.length, sections: c.wing2.sections }];
  return [c.wing];
}

/** Units of the main run that a side run stands in front of: blind corners, closed boxes with no front. */
export function cornerIndexes(c: Config): number[] {
  return [...new Set(wingsOf(c).map((w) => (w.side === "left" ? 0 : c.sections.length - 1)))];
}

export interface KitchenRun { config: Config; side: Side | null; offset: number }

/** Every run as a straight kitchen of its own, with its blind corners closed. A side run starts where the main run's depth ends. */
export function kitchenRuns(c: Config): KitchenRun[] {
  const plain = { ...c, wing: undefined, wing2: undefined };
  const corners = cornerIndexes(c);
  const main = { ...plain, sections: c.sections.map((s, i) => (corners.includes(i) ? { fill: "open" as FillType, shelves: 0, drawers: 0 } : s)) };
  let offset = c.sections.length;
  return [
    { config: main, side: null, offset: 0 },
    ...wingsOf(c).map((w) => {
      const r = { config: { ...plain, width: Math.max(300, w.length - c.depth), sections: w.sections }, side: w.side, offset };
      offset += w.sections.length;
      return r;
    }),
  ];
}

export interface KitchenBlock { x: number; start: number; config: Config; tall: boolean }

/** A run's floor units: groups of base units under the worktop, and each tall unit on its own. */
export function kitchenBlocks(run: Config): KitchenBlock[] {
  const n = run.sections.length;
  const mod = run.width / n;
  const out: KitchenBlock[] = [];
  const plain = { ...run, plinth: true, doors: "hinged" as const, lighting: false, upper: undefined, wing: undefined, wing2: undefined };
  let start = -1;
  const flush = (end: number) => {
    if (start < 0) return;
    out.push({ x: start * mod, start, tall: false, config: { ...plain, type: "sideboard", width: Math.round((end - start) * mod), height: KITCHEN.baseH, sections: run.sections.slice(start, end) } });
    start = -1;
  };
  run.sections.forEach((s, i) => {
    if (!isTall(s.fill)) {
      if (start < 0) start = i;
      return;
    }
    flush(i);
    out.push({ x: i * mod, start: i, tall: true, config: { ...plain, type: "wardrobe", width: Math.round(mod), height: KITCHEN.tallH, sections: [s] } });
  });
  flush(n);
  return out;
}

/**
 * Stretches of worktop along a run (x from, x to): over the base units, not over the tall ones. At the
 * corner the main worktop reaches over a side run, so the side run's worktop starts that much later.
 */
export function worktopSpans({ config: r, side }: KitchenRun): [number, number][] {
  const lead = Math.max(KITCHEN.worktopD, r.depth + 30) - r.depth;
  return kitchenBlocks(r)
    .filter((b) => !b.tall)
    .map((b): [number, number] => {
      let x0 = b.x;
      let x1 = b.x + b.config.width;
      // A right run's x starts at the back wall; a left run's x ends there.
      if (side === "right" && x0 < 1) x0 += lead;
      if (side === "left" && x1 > r.width - 1) x1 -= lead;
      return [x0, x1];
    })
    .filter(([x0, x1]) => x1 > x0);
}

export interface WallRun { x: number; start: number; config: Config }
export function kitchenWalls(c: Config): WallRun[] {
  if (c.upper === false) return [];
  const n = c.sections.length;
  const mod = c.width / n;
  const runs: WallRun[] = [];
  let start = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && c.sections[i].fill !== "oven" && !isTall(c.sections[i].fill)) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      const k = i - start;
      runs.push({
        x: start * mod,
        start,
        config: {
          ...c, type: "wallcab", width: Math.round(k * mod), height: KITCHEN.wallH, depth: KITCHEN.wallD, plinth: false, doors: "hinged", upper: undefined, wing: undefined, wing2: undefined,
          sections: Array.from({ length: k }, () => ({ fill: "shelves" as FillType, shelves: 1, drawers: 0 })),
        },
      });
      start = -1;
    }
  }
  return runs;
}

const isKitchen = (c: Config) => c.type === "kitchen";

/** Every carcass of a kitchen with its part-name prefix and where its units start in the overall numbering. */
function kitchenCarcasses(c: Config) {
  return kitchenRuns(c).flatMap(({ config: r, side, offset }) => {
    const pre = side === "left" ? "Left · " : side === "right" ? "Right · " : "";
    const blocks = kitchenBlocks(r);
    const bases = blocks.filter((b) => !b.tall);
    const talls = blocks.filter((b) => b.tall);
    const walls = kitchenWalls(r);
    const num = (all: unknown[], i: number) => (all.length > 1 ? ` ${i + 1}` : "");
    return [
      ...bases.map((b, i) => ({ config: b.config, offset: offset + b.start, prefix: `${pre}Base${num(bases, i)}` })),
      ...talls.map((b, i) => ({ config: b.config, offset: offset + b.start, prefix: `${pre}Tall${num(talls, i)}` })),
      ...walls.map((w, i) => ({ config: w.config, offset: offset + w.start, prefix: `${pre}Wall${num(walls, i)}` })),
    ];
  });
}

export function parts(c: Config, m: MaterialSet = DEMO_SET): Part[] {
  if (!isKitchen(c)) return carcassParts(c, m);
  return kitchenCarcasses(c).flatMap((k) => carcassParts(k.config, m, k.offset).map((p) => ({ ...p, name: `${k.prefix} · ${p.name}` })));
}

export function hardware(c: Config, m: MaterialSet = DEMO_SET): HardwareItem[] {
  if (!isKitchen(c)) return carcassHardware(c, m);
  const all = kitchenCarcasses(c).flatMap((k) => carcassHardware(k.config, m));
  const items: HardwareItem[] = [];
  for (const h of all) {
    const x = items.find((y) => y.id === h.id && y.sku === h.sku && y.name === h.name);
    if (x) x.qty = Math.round((x.qty + h.qty) * 10) / 10;
    else items.push({ ...h });
  }
  const top = pick(m, c, "worktop");
  // Each stretch of worktop is cut from its own lengths; a side run's worktop starts past the main one's depth.
  const len = top.len || 3050;
  const pieces = kitchenRuns(c).reduce((a, r) => a + worktopSpans(r).reduce((b, [x0, x1]) => b + Math.ceil((x1 - x0) / len), 0), 0);
  if (pieces > 0) items.push({ id: "worktop", sku: top.sku, name: top.name, qty: pieces, unit: top.unit, unitPrice: top.cost, price: top.price, image: top.image });
  return items;
}

export function validate(c: Config, m: MaterialSet = DEMO_SET): Issue[] {
  if (!isKitchen(c)) return carcassValidate(c, m);
  const seen = new Set<string>();
  const out: Issue[] = [];
  for (const i of kitchenCarcasses(c).flatMap((k) => carcassValidate(k.config, m, k.offset))) {
    if (i.code === "wallFixing") continue;
    const k = i.code + JSON.stringify(i.params ?? {});
    if (!seen.has(k)) seen.add(k), out.push(i);
  }
  return out;
}

// ---------- sheets ----------

export interface MaterialSheets {
  material: string; // board sku or "hdf"
  board: Board | null;
  L: number;
  W: number;
  sheets: Sheet[];
  misfit: number[]; // part indexes too big for the sheet
  parts: number[]; // part indexes cut from this material
}

/** Every material's cutting map: how many sheets, and where each part sits. */
export function sheetsOf(c: Config, m: MaterialSet = DEMO_SET, P: Part[] = parts(c, m)): MaterialSheets[] {
  const by = new Map<string, number[]>();
  P.forEach((p, i) => by.set(p.material, [...(by.get(p.material) ?? []), i]));
  return [...by.entries()].map(([material, idx]) => {
    const board = material === "hdf" ? null : boardById(m, material);
    const L = board ? board.L : m.hdf.L;
    const W = board ? board.W : m.hdf.W;
    const grain = !!board && board.group !== "uni";
    const { sheets, misfit } = nest(
      idx.map((i) => ({ id: i, length: P[i].length, width: P[i].width, qty: P[i].qty })),
      L,
      W,
      grain,
    );
    return { material, board, L, W, sheets, misfit, parts: idx };
  });
}

/** Metres of edge band per board, thin for the carcass and thick for fronts, with 10 % for trimming. */
export function edgesOf(P: Part[], m: MaterialSet) {
  const out = new Map<string, { board: Board; front: boolean; metres: number }>();
  for (const p of P) {
    if (p.material === "hdf" || !p.edge) continue;
    const k = `${p.material}|${p.front ? 1 : 0}`;
    const e = out.get(k) ?? { board: boardById(m, p.material), front: !!p.front, metres: 0 };
    e.metres += p.edge * p.qty * 1.1;
    out.set(k, e);
  }
  return [...out.values()].map((e) => {
    const ref = e.front ? e.board.edge?.front ?? e.board.edge?.body : e.board.edge?.body ?? e.board.edge?.front;
    return { ...e, metres: Math.ceil(e.metres), ref: ref ?? null, cost: ref?.cost ?? m.edgeFallback.cost, price: ref?.price ?? m.edgeFallback.price };
  });
}

export function quote(c: Config, m: MaterialSet = DEMO_SET): Quote {
  const P = parts(c, m);
  const maps = sheetsOf(c, m, P);
  let board = 0;
  let hdf = 0;
  for (const s of maps) {
    if (s.board) board += s.sheets.length * s.board.cost;
    else hdf += s.sheets.length * m.hdf.cost;
  }
  const edges = edgesOf(P, m);
  const edgeMetres = edges.reduce((a, e) => a + e.metres, 0);
  const edgeCost = edges.reduce((a, e) => a + e.metres * e.cost, 0) + edgeMetres * PRICING.edgeServicePerM;
  let cut = 0;
  let drill = 0;
  for (const p of P) {
    cut += ((2 * (p.length + p.width)) / 1000) * p.qty;
    drill += p.qty;
  }
  const ops = cut * PRICING.cutPerM + drill * PRICING.drillPerPart;
  const hw = hardware(c, m).reduce((a, h) => a + h.qty * h.unitPrice, 0);
  const production = board + hdf + edgeCost + ops + hw;
  const design = production * PRICING.designFee;
  const packaging = production * PRICING.packaging;
  const commercial = (production + design + packaging) * (PRICING.markup - 1);
  const volume = ((c.width + (isKitchen(c) && c.wing ? c.wing.length : 0)) * (isKitchen(c) ? (c.upper === false ? 900 : 2170) : c.height) * c.depth) / 1e9;
  const transport = PRICING.transportBase + volume * PRICING.transportPerM3;
  const assembly = production * PRICING.assembly + 60;

  const r = (v: number) => Math.round(v * 100) / 100;
  const lines = [
    { key: "materials", amount: r(board + hdf + edgeCost) },
    { key: "operations", amount: r(ops) },
    { key: "hardware", amount: r(hw) },
    { key: "design", amount: r(design) },
    { key: "packaging", amount: r(packaging) },
    { key: "service", amount: r(commercial) },
    { key: "transport", amount: r(transport) },
    { key: "assembly", amount: r(assembly) },
  ];
  const net = r(lines.reduce((a, l) => a + l.amount, 0));
  const vat = r(net * PRICING.vat);
  return { lines, net, vat, total: r(net + vat) };
}

export interface ShopLine {
  sku: string;
  name: string;
  qty: number;
  unit: string;
  price: number; // per unit incl. VAT
  image: string | null;
  kind: "board" | "hdf" | "edge" | "hardware";
}

/** The materials to buy for a self-build: whole sheets, edge band by the metre, hardware. Catalogue products only. */
export function shoppingList(c: Config, m: MaterialSet = DEMO_SET): { lines: ShopLine[]; missing: string[] } {
  const P = parts(c, m);
  const lines: ShopLine[] = [];
  const missing: string[] = [];
  for (const s of sheetsOf(c, m, P)) {
    if (s.board) lines.push({ sku: s.board.sku, name: s.board.name, qty: s.sheets.length, unit: "лист", price: s.board.price, image: s.board.image, kind: "board" });
    else if (m.hdf.sku) lines.push({ sku: m.hdf.sku, name: m.hdf.name, qty: s.sheets.length, unit: "лист", price: m.hdf.price, image: null, kind: "hdf" });
    else missing.push(m.hdf.name);
  }
  for (const e of edgesOf(P, m)) {
    if (e.ref) lines.push({ sku: e.ref.sku, name: e.ref.name, qty: e.metres, unit: "м.п.", price: e.ref.price, image: null, kind: "edge" });
    else missing.push(`Edge band · ${e.board.name}`);
  }
  for (const h of hardware(c, m)) {
    if (h.sku) lines.push({ sku: h.sku, name: h.name, qty: h.qty, unit: h.unit, price: h.price, image: h.image, kind: "hardware" });
    else missing.push(h.name);
  }
  // The same product twice (a board for carcass and fronts): one line.
  const merged = new Map<string, ShopLine>();
  for (const l of lines) {
    const x = merged.get(l.sku);
    if (x) x.qty += l.qty;
    else merged.set(l.sku, { ...l });
  }
  return { lines: [...merged.values()], missing };
}

export function summary(c: Config, m: MaterialSet = DEMO_SET): string {
  return `${c.type} ${c.width}×${c.height}×${c.depth} mm, ${c.sections.length} sections [${c.sections
    .map((s) => `${s.fill}(shelves ${s.shelves}, drawers ${s.drawers})`)
    .join(", ")}], doors ${c.doors}, body ${boardById(m, c.bodyDecor).name}, fronts ${boardById(m, c.frontDecor).name}, handle ${c.handle}, plinth ${c.plinth}, lighting ${c.lighting}`;
}
