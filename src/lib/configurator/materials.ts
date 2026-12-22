// What the configurator builds from: boards, edge bands, back panels and hardware.
// On the site this set comes from the real catalogue (materials.server.ts); the demo set
// below keeps the engine working where no catalogue is loaded (AI prompts, tests, the home page).
// Cost fields are filled on the server only: publicMaterials() removes them before a set goes to a browser.
import { DECORS, EDGE_PRICE_PER_M, HANDLES, HARDWARE, HDF_PRICE_PER_M2 } from "./catalog";

export type Slot = "hinge" | "runner" | "pin" | "screw" | "leg" | "rod" | "ledStrip" | "ledProfile" | "bar" | "knob" | "gola" | "push" | "track" | "rollers" | "hanger" | "worktop";
export const SLOTS: Slot[] = ["hinge", "runner", "pin", "screw", "leg", "rod", "ledStrip", "ledProfile", "bar", "knob", "gola", "push", "track", "rollers", "hanger", "worktop"];

export type Group = "uni" | "wood" | "stone" | "fantasy" | "metal";

export interface EdgeRef {
  sku: string;
  name: string;
  t: number; // mm
  cost?: number; // EUR per metre, excl. VAT; server only
  price: number; // EUR per metre, shop price incl. VAT
}

export interface Board {
  sku: string;
  name: string;
  brand: string;
  code: string | null;
  kind: "chip" | "mdf";
  group: Group;
  shade: string | null;
  gloss: boolean;
  grain: "long" | "cross";
  L: number; // sheet, mm
  W: number;
  T: number;
  cost?: number; // EUR per sheet, excl. VAT; server only
  price: number; // EUR per sheet, shop price incl. VAT
  image: string | null;
  color: string; // preview colour until the texture loads
  inStock: boolean;
  usage: ("body" | "front")[];
  edge?: { body?: EdgeRef; front?: EdgeRef; near?: boolean };
}

export interface HwOption {
  sku: string | null; // null: not in the catalogue, priced as an estimate
  name: string;
  cost?: number; // EUR per unit, excl. VAT; server only
  price: number; // EUR per unit incl. VAT
  unit: string; // as sold: "шт", "к-т", "м.п."
  len: number | null; // mm, for profiles, rails and runners
  image: string | null;
  inStock: boolean;
}

export interface BackPanel {
  sku: string | null;
  name: string;
  L: number;
  W: number;
  cost?: number; // EUR excl. VAT; server only
  price: number;
}

export interface MaterialSet {
  real: boolean;
  boards: Board[];
  hdf: BackPanel;
  hw: Record<Slot, HwOption[]>;
  edgeFallback: { price: number }; // per metre, when a board has no matched edge band
}

/** A preview colour for a decor's shade, before its photo has loaded. */
export const SHADE_COLOR: Record<string, string> = {
  Білий: "#f1efe9",
  Бежевий: "#d9c8ae",
  Сірий: "#a7a39c",
  Чорний: "#2d2c2b",
  Коричневий: "#7a5638",
  Зелений: "#7f8f74",
  Синій: "#4f6177",
  Червоний: "#8e3b33",
  Жовтий: "#d9b45a",
  Рожевий: "#d6a9a2",
  Помаранчевий: "#c9733f",
  Фіолетовий: "#6f5a74",
  Блакитний: "#9db7c9",
  Золотий: "#b8955a",
  Срібний: "#b9bbbd",
};

// ---------- demo set ----------
const VAT = 1.21;
const DEMO_SHEET = { L: 2800, W: 2070 };
const demoHw = (name: string, cost: number, unit = "шт", len: number | null = null): HwOption => ({ sku: null, name, price: Math.round(cost * VAT * 100) / 100, unit, len, image: null, inStock: true });

export const DEMO_SET: MaterialSet = {
  real: false,
  boards: DECORS.map((d) => {
    const cost = Math.round(d.pricePerM2 * (DEMO_SHEET.L * DEMO_SHEET.W) / 1e6 * 100) / 100;
    return {
      sku: d.id,
      name: d.name,
      brand: "",
      code: d.supplierCode.split(" ")[0],
      kind: d.pricePerM2 > 60 ? "mdf" : "chip",
      group: /oak|walnut|veneer/.test(d.id) ? "wood" : "uni",
      shade: null,
      gloss: false,
      grain: "long",
      ...DEMO_SHEET,
      T: 18,
      price: Math.round(cost * VAT * 100) / 100,
      image: null,
      color: d.color,
      inStock: true,
      usage: d.usage,
    } satisfies Board;
  }),
  hdf: { sku: null, name: "HDF 3 mm white", L: 2800, W: 2070, price: Math.round(HDF_PRICE_PER_M2 * 5.796 * VAT * 100) / 100 },
  hw: {
    hinge: [demoHw(HARDWARE.hinge.name, HARDWARE.hinge.price)],
    runner: [demoHw(HARDWARE.runner.name, HARDWARE.runner.price, "к-т", 500)],
    pin: [demoHw("Shelf support pin", HARDWARE.shelfPin.price / 4)],
    screw: [demoHw("Confirmat screw 7×50", HARDWARE.confirmat.price / 10)],
    leg: [demoHw(HARDWARE.leg.name, HARDWARE.leg.price)],
    rod: [demoHw(HARDWARE.rod.name, HARDWARE.rod.price, "м.п.")],
    ledStrip: [demoHw("LED strip 24 V, warm white", HARDWARE.led.price * 0.4, "м.п.")],
    ledProfile: [demoHw("LED profile with diffuser", HARDWARE.led.price * 0.6, "м.п.")],
    bar: [demoHw(HANDLES.bar.name, HANDLES.bar.price)],
    knob: [demoHw(HANDLES.knob.name, HANDLES.knob.price)],
    gola: [demoHw(HANDLES.gola.name, HANDLES.gola.price, "м.п.")],
    push: [demoHw(HANDLES.push.name, HANDLES.push.price)],
    track: [demoHw(HARDWARE.sliding.name, HARDWARE.sliding.price, "м.п.")],
    rollers: [demoHw(HARDWARE.slidingDoorKit.name, HARDWARE.slidingDoorKit.price)],
    hanger: [demoHw(HARDWARE.hanger.name, HARDWARE.hanger.price, "к-т")],
    worktop: [demoHw(HARDWARE.worktop.name, HARDWARE.worktop.price, "шт", 3050)],
  },
  edgeFallback: { price: Math.round(EDGE_PRICE_PER_M * VAT * 100) / 100 },
};

/** Fills empty slots of a real set with the demo estimate, so every part has a price. */
export function withFallbacks(m: Omit<MaterialSet, "hw"> & { hw: Partial<Record<Slot, HwOption[]>> }): MaterialSet {
  const hw = {} as Record<Slot, HwOption[]>;
  for (const s of SLOTS) hw[s] = m.hw[s]?.length ? m.hw[s]! : DEMO_SET.hw[s];
  return { ...m, hw };
}

export function boardById(m: MaterialSet, id: string): Board {
  return m.boards.find((b) => b.sku === id) ?? m.boards[0];
}

/** Old saved projects and the AI use demo ids ("white-w980"): find the real board with that decor code. */
export function resolveBoardId(m: MaterialSet, id: string | undefined, usage: "body" | "front"): string | undefined {
  if (!id) return undefined;
  if (m.boards.some((b) => b.sku === id)) return id;
  const demo = DECORS.find((d) => d.id === id);
  const code = demo?.supplierCode.split(" ")[0];
  const hit = code && m.boards.filter((b) => b.code === code && b.usage.includes(usage)).sort((a, b) => Number(b.inStock) - Number(a.inStock))[0];
  return hit ? hit.sku : undefined;
}

/** Runner families: one product line in several lengths. */
export function runnerFamily(o: HwOption) {
  return o.name.replace(/L\s*=?\s*\d+\s*(мм|mm)?/i, "").replace(/\s+/g, " ").trim();
}
