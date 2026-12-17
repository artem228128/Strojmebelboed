import { DECORS, EDGE_PRICE_PER_M, HANDLES, HARDWARE, HDF_PRICE_PER_M2, PRICING, decorById } from "./catalog";
import type { Config, FillType, HardwareItem, Issue, Part, Quote, Section } from "./types";

export const T = 18; // board thickness, mm
export const BACK_T = 4; // HDF back panel
export const PLINTH_H = 100;
export const DOOR_GAP = 3;
export const MAX_BOARD = 2780; // usable length of a 2800×2070 board
export const MAX_HINGED_LEAF = 600;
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
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bring any (e.g. AI-generated) config into the allowed numeric ranges and known ids. */
export function normalizeConfig(c: Partial<Config>): Config {
  const base = PRESETS[c.type ?? "wardrobe"] ?? DEFAULT_CONFIG;
  const sections = (c.sections?.length ? c.sections : base.sections)
    .slice(0, LIMITS.sections[1])
    .map((s: Partial<Section>) => ({
      fill: FILLS.includes(s.fill as FillType) ? (s.fill as FillType) : "shelves",
      shelves: Math.round(clamp(Number(s.shelves ?? 0), ...LIMITS.shelves)),
      drawers: Math.round(clamp(Number(s.drawers ?? 0), ...LIMITS.drawers)),
    }));
  const decorIds = DECORS.map((d) => d.id);
  return {
    type: c.type && c.type in PRESETS ? c.type : base.type,
    width: Math.round(clamp(Number(c.width ?? base.width), ...LIMITS.width)),
    height: Math.round(clamp(Number(c.height ?? base.height), ...LIMITS.height)),
    depth: Math.round(clamp(Number(c.depth ?? base.depth), ...LIMITS.depth)),
    sections,
    doors: c.doors && ["hinged", "sliding", "none"].includes(c.doors) ? c.doors : base.doors,
    bodyDecor: c.bodyDecor && decorIds.includes(c.bodyDecor) ? c.bodyDecor : base.bodyDecor,
    frontDecor: c.frontDecor && decorIds.includes(c.frontDecor) ? c.frontDecor : base.frontDecor,
    handle: c.handle && c.handle in HANDLES ? c.handle : base.handle,
    plinth: c.plinth ?? base.plinth,
    lighting: c.lighting ?? base.lighting,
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
  const spread = (from: number, to: number, n: number) => {
    for (let i = 1; i <= n; i++) shelves.push(from + ((to - from) * i) / (n + 1) - T / 2);
  };
  switch (s.fill) {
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
  return { shelves: shelves.filter((y) => y > 0 && y < innerH - T), rod, drawers };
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
    drawerFronts: s.fill === "drawers" && c.doors !== "sliding",
  }));

  const leaves: Layout["leaves"] = [];
  if (c.doors === "hinged") {
    c.sections.forEach((s, i) => {
      if (s.fill === "drawers") return; // drawer fronts instead
      const sx = i * (innerW + T);
      const outerW = innerW + 2 * T;
      const count = outerW > MAX_HINGED_LEAF ? 2 : 1;
      const w = outerW / count - DOOR_GAP;
      for (let k = 0; k < count; k++)
        leaves.push({ x: sx + k * (outerW / count) + DOOR_GAP / 2, w, h: carcassH - DOOR_GAP, y: plinthH + DOOR_GAP / 2, z: c.depth });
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

export function validate(c: Config): Issue[] {
  const issues: Issue[] = [];
  const L = layout(c);
  const err = (code: string, params?: Issue["params"]) => issues.push({ level: "error", code, params });
  const warn = (code: string, params?: Issue["params"]) => issues.push({ level: "warning", code, params });

  if (L.carcassH > MAX_BOARD) err("panelTooLong", { max: MAX_BOARD });
  if (c.width > MAX_BOARD && c.sections.length < 2) err("topTooLong", { max: MAX_BOARD });
  L.sections.forEach((s, i) => {
    const idx = i + 1;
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
  if (c.type === "wardrobe" && c.depth < 450) warn("shallowWardrobe");
  if (c.height / c.depth > 6 && c.height > 1800) warn("wallFixing");
  return issues;
}

// ---------- specification ----------

export function parts(c: Config): Part[] {
  const L = layout(c);
  const D = c.depth - BACK_T;
  const innerD = c.doors === "sliding" ? D - 100 : D;
  const out: Part[] = [];
  const add = (p: Part) => p.qty > 0 && out.push(p);
  const n = c.sections.length;

  add({ name: "Side panel", material: c.bodyDecor, length: L.carcassH, width: D, thickness: T, qty: n + 1, edge: L.carcassH / 1000 });
  L.sections.forEach((s, i) => {
    const w = Math.round(s.width);
    add({ name: `Top / bottom S${i + 1}`, material: c.bodyDecor, length: w, width: D, thickness: T, qty: 2, edge: w / 1000 });
    if (s.shelves.length)
      add({ name: `Shelf S${i + 1}`, material: c.bodyDecor, length: w - 2, width: innerD - 20, thickness: T, qty: s.shelves.length, edge: w / 1000 });
    if (s.drawers.length) {
      const boxW = w - 26;
      const boxD = Math.min(innerD - 30, 500);
      const sideH = Math.max(80, Math.min(s.drawers[0].h - 60, 160));
      add({ name: `Drawer side S${i + 1}`, material: c.bodyDecor, length: boxD, width: sideH, thickness: 16, qty: 2 * s.drawers.length, edge: boxD / 1000 });
      add({ name: `Drawer front/back S${i + 1}`, material: c.bodyDecor, length: boxW - 32, width: sideH, thickness: 16, qty: 2 * s.drawers.length, edge: 0 });
      add({ name: `Drawer bottom S${i + 1}`, material: "hdf", length: boxW, width: boxD, thickness: BACK_T, qty: s.drawers.length, edge: 0 });
      if (s.drawerFronts)
        add({ name: `Drawer face S${i + 1}`, material: c.frontDecor, length: w + 2 * T - DOOR_GAP, width: Math.round(s.drawers[0].h + (2 * T) / s.drawers.length - DOOR_GAP), thickness: T, qty: s.drawers.length, edge: (2 * (w + 2 * T + s.drawers[0].h)) / 1000 });
    }
  });
  add({ name: "Back panel", material: "hdf", length: L.carcassH - 4, width: c.width - 4, thickness: BACK_T, qty: 1, edge: 0 });
  if (c.plinth) add({ name: "Plinth board", material: c.bodyDecor, length: c.width, width: PLINTH_H - 10, thickness: T, qty: 1, edge: c.width / 1000 });
  const leafGroups = new Map<string, { w: number; h: number; qty: number }>();
  L.leaves.forEach((l) => {
    const k = `${Math.round(l.w)}x${Math.round(l.h)}`;
    const g = leafGroups.get(k) ?? { w: Math.round(l.w), h: Math.round(l.h), qty: 0 };
    g.qty++;
    leafGroups.set(k, g);
  });
  leafGroups.forEach((g) =>
    add({ name: c.doors === "sliding" ? "Sliding door leaf" : "Door", material: c.frontDecor, length: g.h, width: g.w, thickness: T, qty: g.qty, edge: (2 * (g.w + g.h)) / 1000 }),
  );
  return out;
}

export function hardware(c: Config): HardwareItem[] {
  const L = layout(c);
  const items: HardwareItem[] = [];
  const add = (id: keyof typeof HARDWARE, qty: number) =>
    qty > 0 && items.push({ id, name: HARDWARE[id].name, qty: Math.ceil(qty * 10) / 10, unitPrice: HARDWARE[id].price });

  const hingesPerLeaf = (h: number) => (h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5);
  if (c.doors === "hinged") add("hinge", L.leaves.reduce((a, l) => a + hingesPerLeaf(l.h), 0));
  if (c.doors === "sliding") {
    add("sliding", (c.width / 1000) * 2);
    add("slidingDoorKit", L.leaves.length);
  }
  const drawers = L.sections.reduce((a, s) => a + s.drawers.length, 0);
  add("runner", drawers);
  add("rod", L.sections.reduce((a, s) => a + (s.rod !== null ? s.width / 1000 : 0), 0));
  add("shelfPin", L.sections.reduce((a, s) => a + s.shelves.length, 0));
  const partCount = parts(c).reduce((a, p) => a + p.qty, 0);
  add("confirmat", Math.ceil((partCount * 4) / 10));
  if (c.plinth) add("leg", (Math.ceil(c.width / 600) + 1) * 2);
  if (c.lighting) add("led", c.width / 1000);

  const fronts = L.leaves.length + L.sections.reduce((a, s) => a + (s.drawerFronts ? s.drawers.length : 0), 0);
  if (c.doors !== "none" || fronts > 0) {
    const h = HANDLES[c.handle];
    const qty = c.handle === "gola" ? c.width / 1000 : c.doors === "sliding" ? L.leaves.length : fronts;
    if (qty > 0) items.push({ id: `handle-${c.handle}`, name: h.name, qty: Math.ceil(qty * 10) / 10, unitPrice: h.price });
  }
  return items;
}

export function quote(c: Config): Quote {
  const P = parts(c);
  const area = (p: Part) => (p.length * p.width * p.qty) / 1e6;
  let board = 0;
  let hdf = 0;
  let edge = 0;
  let cut = 0;
  let drill = 0;
  for (const p of P) {
    if (p.material === "hdf") hdf += area(p) * HDF_PRICE_PER_M2;
    else board += area(p) * decorById(p.material).pricePerM2 * (p.thickness / T);
    edge += p.edge * p.qty;
    cut += ((2 * (p.length + p.width)) / 1000) * p.qty;
    drill += p.qty;
  }
  board *= PRICING.wasteFactor;
  hdf *= PRICING.wasteFactor;
  const edgeCost = edge * (EDGE_PRICE_PER_M + PRICING.edgeServicePerM);
  const ops = cut * PRICING.cutPerM + drill * PRICING.drillPerPart;
  const hw = hardware(c).reduce((a, h) => a + h.qty * h.unitPrice, 0);
  const production = board + hdf + edgeCost + ops + hw;
  const design = production * PRICING.designFee;
  const packaging = production * PRICING.packaging;
  const commercial = (production + design + packaging) * (PRICING.markup - 1);
  const volume = (c.width * c.height * c.depth) / 1e9;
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

export function summary(c: Config): string {
  return `${c.type} ${c.width}×${c.height}×${c.depth} mm, ${c.sections.length} sections [${c.sections
    .map((s) => `${s.fill}(shelves ${s.shelves}, drawers ${s.drawers})`)
    .join(", ")}], doors ${c.doors}, body ${decorById(c.bodyDecor).name}, fronts ${decorById(c.frontDecor).name}, handle ${c.handle}, plinth ${c.plinth}, lighting ${c.lighting}`;
}
