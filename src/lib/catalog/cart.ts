"use client";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "./types";

export interface CartLine { sku: string; qty: number; item: CartItem }

interface CartState {
  lines: CartLine[];
  add: (item: CartItem, qty?: number) => void;
  setQty: (sku: string, qty: number) => void;
  remove: (sku: string) => void;
  clear: () => void;
}

const clamp = (n: number) => Math.max(1, Math.min(9999, Math.round(n) || 1));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (item, qty = 1) =>
        set((s) => {
          const found = s.lines.find((l) => l.sku === item.sku);
          return { lines: found ? s.lines.map((l) => (l.sku === item.sku ? { ...l, item, qty: clamp(l.qty + qty) } : l)) : [...s.lines, { sku: item.sku, qty: clamp(qty), item }] };
        }),
      setQty: (sku, qty) => set((s) => ({ lines: s.lines.map((l) => (l.sku === sku ? { ...l, qty: clamp(qty) } : l)) })),
      remove: (sku) => set((s) => ({ lines: s.lines.filter((l) => l.sku !== sku) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "awa-cart",
      version: 2,
      migrate: () => ({ lines: [] }), // v1 lines had no item snapshot
    },
  ),
);

export function useCartHydrated() {
  return useSyncExternalStore(
    (cb) => useCart.persist.onFinishHydration(cb),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
}

// ---- cart drawer and "added to cart" notice (not persisted)
interface CartUIState {
  open: boolean;
  toast: { item: CartItem; qty: number; key: number } | null;
  openCart: () => void;
  closeCart: () => void;
  notify: (item: CartItem, qty: number) => void;
  dismiss: () => void;
}

export const useCartUI = create<CartUIState>()((set) => ({
  open: false,
  toast: null,
  openCart: () => set({ open: true, toast: null }),
  closeCart: () => set({ open: false }),
  notify: (item, qty) => set({ toast: { item, qty, key: Date.now() } }),
  dismiss: () => set({ toast: null }),
}));
