import type { Unit, Visual } from "./data";

// One catalogue item as the site shows it, whatever its source (supplier import or demo data).
export interface Item {
  sku: string;
  name: string;
  original?: string; // the supplier's own name, before translation: search matches it too
  brand: string;
  price: number; // EUR incl. NL VAT
  unit: string; // localised unit label
  inStock: boolean;
  images: string[];
  section: { id: string; name: string };
  sub: { id: string; name: string } | null;
  specs: [string, string][];
  url?: string; // supplier page
  visual?: Visual;
  color?: string;
  plain?: boolean;
  decorId?: string;
  popularity: number;
}

export type { Unit };

// What the cart keeps: a snapshot, so it works without loading the catalogue.
export interface CartItem {
  sku: string;
  name: string;
  price: number;
  unit: string;
  image?: string;
  visual?: Visual;
  color?: string;
  plain?: boolean;
}
