"use client";
import { useState } from "react";
import type { Dict } from "@/i18n/dict";
import type { CartItem } from "@/lib/catalog/types";
import { AddToCart } from "./AddToCart";
import { Qty } from "./Qty";

export function ProductBuy({ item, t }: { item: CartItem; t: Dict["catalog"] }) {
  const [qty, setQty] = useState(1);
  return (
    <div className="mt-6 flex gap-3">
      <Qty value={qty} onChange={setQty} labels={{ qty: t.qty, dec: t.drawer.decrease, inc: t.drawer.increase }} />
      <AddToCart item={item} qty={qty} label={t.add} added={t.added} />
    </div>
  );
}
