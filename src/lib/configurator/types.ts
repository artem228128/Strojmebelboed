export type FurnitureType = "wardrobe" | "sideboard" | "bookcase" | "tvunit" | "shoe" | "hallway" | "wallcab" | "wallshelf" | "kitchen";
export type DoorType = "hinged" | "sliding" | "none";
export type FillType = "shelves" | "rod" | "rod_shelf" | "drawers" | "drawers_shelves" | "open" | "sink" | "oven" | "tall_oven" | "tall_fridge";
export type HandleType = "bar" | "knob" | "gola" | "push";

export interface Section {
  fill: FillType;
  shelves: number; // number of shelves (for shelf-based fills)
  drawers: number; // number of drawers (for drawer-based fills)
}

export interface Config {
  type: FurnitureType;
  width: number; // mm
  height: number; // mm
  depth: number; // mm
  sections: Section[];
  doors: DoorType;
  bodyDecor: string;
  frontDecor: string;
  handle: HandleType;
  plinth: boolean;
  lighting: boolean;
  /** Kitchen: a row of wall cabinets above the base units. */
  upper?: boolean;
  /** Corner kitchen: a second run of units along the side wall. length runs from the back wall, corner included. */
  wing?: { side: "left" | "right"; length: number; sections: Section[] };
  /** U-shaped kitchen: a second side run along the opposite wall (wing is then the left one). */
  wing2?: { length: number; sections: Section[] };
  /** Chosen catalogue product per hardware slot (for runners: the product line). Empty: the default. */
  hw?: Partial<Record<string, string>>;
}

export interface Part {
  name: string;
  material: string; // decor id or "hdf"
  length: number; // mm
  width: number; // mm
  thickness: number; // mm
  qty: number;
  edgeL: 0 | 1 | 2; // long sides with edge banding
  edgeW: 0 | 1 | 2; // short sides with edge banding
  edge: number; // metres of edge banding per piece
  front?: boolean; // a front: thick edge band
}

export interface HardwareItem {
  id: string; // slot
  sku: string | null; // catalogue product; null when priced as an estimate
  name: string;
  qty: number; // in the unit it is sold in
  unit: string;
  cost?: number; // per unit, EUR excl. VAT; on the server only (see pricing.server.ts)
  price: number; // shop price per unit incl. VAT
  image: string | null;
}

export interface Issue {
  level: "error" | "warning";
  code: string;
  params?: Record<string, string | number>;
}

export interface PriceLine {
  key: string;
  amount: number;
}

/** What the client wants done besides the furniture itself. */
export interface Service {
  assembly?: boolean; // false: delivery only, the client installs it
  postcode?: string;
}

export interface Quote {
  /** "incomplete": something has no known price, so `total` covers only the lines shown. */
  status: "estimate" | "incomplete";
  lines: PriceLine[];
  net: number;
  vat: number;
  total: number;
  /** What has no price yet: "material", "delivery", "assembly", "prices" (the rules are out of date), "rows". */
  missing: string[];
  /** What the price leaves out on purpose or doesn't know yet: "assembly", "zone". */
  exclusions: string[];
  validUntil: string;
  rules: number; // version of the price rules
}
