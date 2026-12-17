"use client";
import { useState } from "react";
import type { Dict } from "@/i18n/dict";
import type { CartItem } from "@/lib/catalog/types";
import { AddToCart } from "./AddToCart";

export function ProductBuy({ item, t }: { item: CartItem; t: Dict["catalog"] }) {
  const [qty, setQty] = useState(1);
  const clamp = (n: number) => Math.max(1, Math.min(9999, Math.round(n) || 1));
  const step = (d: number) => setQty((q) => clamp(q + d));
  return (
    <div className="mt-6 flex gap-3">
      <div className="flex items-center rounded-full border border-line bg-white" role="group" aria-label={t.qty}>
        <button type="button" className="h-[52px] w-11 text-lg" aria-label="−1" onClick={() => step(-1)}>−</button>
        <input aria-label={t.qty} inputMode="numeric" className="tnum h-[52px] w-12 bg-transparent text-center outline-none" value={qty} onChange={(e) => setQty(clamp(Number(e.target.value)))} />
        <button type="button" className="h-[52px] w-11 text-lg" aria-label="+1" onClick={() => step(1)}>+</button>
      </div>
      <AddToCart item={item} qty={qty} label={t.add} added={t.added} />
    </div>
  );
}
