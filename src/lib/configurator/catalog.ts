// Demo material & hardware catalogue. In production this is fed from the supplier
// (VIYAR) catalogue sync — ids, prices and availability come from that feed.

export interface Decor {
  id: string;
  name: string;
  supplierCode: string;
  color: string; // hex used for 3D preview
  roughness: number;
  pricePerM2: number; // EUR, 18 mm board
  usage: ("body" | "front")[];
}

export const DECORS: Decor[] = [
  { id: "white-w980", name: "Platinum White", supplierCode: "W980 ST2", color: "#f2f1ec", roughness: 0.6, pricePerM2: 24, usage: ["body", "front"] },
  { id: "cashmere-u702", name: "Cashmere Grey", supplierCode: "U702 ST9", color: "#c9beae", roughness: 0.7, pricePerM2: 27, usage: ["body", "front"] },
  { id: "graphite-u961", name: "Graphite Black", supplierCode: "U961 ST2", color: "#3a3a3c", roughness: 0.6, pricePerM2: 27, usage: ["body", "front"] },
  { id: "oak-halifax", name: "Halifax Oak Natural", supplierCode: "H1180 ST37", color: "#b98a5c", roughness: 0.8, pricePerM2: 31, usage: ["body", "front"] },
  { id: "oak-gladstone", name: "Gladstone Oak Sand", supplierCode: "H3309 ST28", color: "#c8a77f", roughness: 0.8, pricePerM2: 31, usage: ["body", "front"] },
  { id: "walnut-lincoln", name: "Lincoln Walnut", supplierCode: "H3352 ST19", color: "#6b4a33", roughness: 0.75, pricePerM2: 33, usage: ["body", "front"] },
  { id: "sage-u636", name: "Sage Green", supplierCode: "U636 ST9", color: "#8d9a83", roughness: 0.7, pricePerM2: 29, usage: ["front"] },
  { id: "mdf-paint-ivory", name: "MDF painted — Ivory matt", supplierCode: "MDF-RAL1013", color: "#ece4d2", roughness: 0.45, pricePerM2: 118, usage: ["front"] },
  { id: "veneer-oak", name: "Natural oak veneer", supplierCode: "VEN-OAK-R", color: "#a8794c", roughness: 0.65, pricePerM2: 142, usage: ["front"] },
];

export const HDF_PRICE_PER_M2 = 6.5;
export const EDGE_PRICE_PER_M = 0.9;

export const HANDLES = {
  bar: { name: "Bar handle 160 mm, brushed steel", price: 7.8 },
  knob: { name: "Knob Ø30, matt black", price: 4.9 },
  gola: { name: "Gola profile (per metre)", price: 14.5 },
  push: { name: "Push-to-open (Tip-On)", price: 9.6 },
} as const;

export const HARDWARE = {
  hinge: { name: "Concealed hinge 110°, soft-close", price: 3.4 },
  runner: { name: "Drawer runner set, full extension, soft-close", price: 21 },
  rod: { name: "Wardrobe rod oval + holders (per metre)", price: 6.2 },
  sliding: { name: "Sliding door system top/bottom track (per metre)", price: 38 },
  slidingDoorKit: { name: "Sliding door roller kit (per leaf)", price: 24 },
  shelfPin: { name: "Shelf support pin (set of 4)", price: 0.6 },
  confirmat: { name: "Confirmat screw 7×50 (pack of 10)", price: 0.9 },
  leg: { name: "Adjustable plinth leg 100 mm", price: 1.7 },
  hanger: { name: "Concealed cabinet hanger set (pair)", price: 9 },
  worktop: { name: "Laminated worktop 3050×600×38 mm", price: 95 },
  led: { name: "LED profile with diffuser + driver (per metre)", price: 19 },
} as const;

export function decorById(id: string): Decor {
  return DECORS.find((d) => d.id === id) ?? DECORS[0];
}

// Commercial coefficients — editable from the admin panel in later phases.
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
  vat: 0.21, // NL VAT
};
