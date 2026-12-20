"use client";
import { useState } from "react";
import type { Dict } from "@/i18n/dict";
import type { CartItem } from "@/lib/catalog/types";
import { AddToCart } from "./AddToCart";

const stepBtn = "grid h-11 w-11 place-items-center rounded-full transition-[background-color,transform,opacity] duration-150 hover:bg-paper active:scale-90 disabled:opacity-35 disabled:hover:bg-transparent";

export function ProductBuy({ item, t }: { item: CartItem; t: Dict["catalog"] }) {
  const [qty, setQty] = useState(1);
  const clamp = (n: number) => Math.max(1, Math.min(9999, Math.round(n) || 1));
  const step = (d: number) => setQty((q) => clamp(q + d));
  return (
    <div className="mt-6 flex gap-3">
      <div className="flex shrink-0 items-center rounded-full border border-line bg-white p-1" role="group" aria-label={t.qty}>
        <button type="button" className={stepBtn} aria-label="−1" disabled={qty <= 1} onClick={() => step(-1)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2.5 7h9" /></svg>
        </button>
        <input aria-label={t.qty} inputMode="numeric" className="tnum h-11 w-10 bg-transparent text-center font-medium outline-none" value={qty} onChange={(e) => setQty(clamp(Number(e.target.value)))} onFocus={(e) => e.target.select()} />
        <button type="button" className={stepBtn} aria-label="+1" onClick={() => step(1)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M2.5 7h9M7 2.5v9" /></svg>
        </button>
      </div>
      <AddToCart item={item} qty={qty} label={t.add} added={t.added} />
    </div>
  );
}
