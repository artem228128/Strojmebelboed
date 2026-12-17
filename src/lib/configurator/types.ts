export type FurnitureType = "wardrobe" | "sideboard" | "bookcase";
export type DoorType = "hinged" | "sliding" | "none";
export type FillType = "shelves" | "rod" | "rod_shelf" | "drawers" | "drawers_shelves" | "open";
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
}

export interface Part {
  name: string;
  material: string; // decor id or "hdf"
  length: number; // mm
  width: number; // mm
  thickness: number; // mm
  qty: number;
  edge: number; // metres of edge banding per piece
}

export interface HardwareItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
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

export interface Quote {
  lines: PriceLine[];
  net: number;
  vat: number;
  total: number;
}
