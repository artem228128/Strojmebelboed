"use client";
import { useState } from "react";
import { useCart, useCartUI } from "@/lib/catalog/cart";
import type { CartItem } from "@/lib/catalog/types";

export function AddToCart({ item, label, added, compact = false, qty = 1 }: { item: CartItem; label: string; added: string; compact?: boolean; qty?: number }) {
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        add(item, qty);
        useCartUI.getState().notify(item, qty);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
      aria-label={compact ? label : undefined}
      className={compact ? "grid h-10 w-10 place-items-center rounded-full bg-ink text-white transition-transform hover:scale-105 active:scale-95" : "btn-primary btn-lg min-w-0 flex-1 max-sm:!px-4"}
    >
      <span aria-live="polite" className={compact ? "sr-only" : ""}>{done ? added : label}</span>
      {compact && (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          {done ? <path d="M4 10.5l4 4 8-9" /> : <path d="M10 4v12M4 10h12" />}
        </svg>
      )}
    </button>
  );
}
