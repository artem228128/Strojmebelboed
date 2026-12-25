"use client";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Row, Series } from "./model";

/** A first row of a series: its most common door. */
export const startRow = (series: Series): Row => ({
  id: crypto.randomUUID(), series, part: "door", side: "left", opening: "handle", module: "", qty: 1,
  ...{ metod: { w: 600, h: 800 }, pax: { w: 500, h: 2290 }, besta: { w: 600, h: 640 } }[series],
});

interface State {
  rows: Row[];
  decor: string;
  assembly: boolean;
  postcode: string;
  put: (p: Partial<Pick<State, "decor" | "assembly" | "postcode">>) => void;
  add: (r: Row) => void;
  change: (id: string, p: Partial<Row>) => void;
  copy: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}
export const MAX_ROWS = 60;

// Shared by the list and the request form on the same page; kept for this tab only, like the form's draft.
export const useIkea = create<State>()(
  persist(
    (set) => ({
      rows: [], decor: "", assembly: true, postcode: "",
      put: (p) => set(p),
      add: (r) => set((s) => (s.rows.length < MAX_ROWS ? { rows: [...s.rows, r] } : s)),
      change: (id, p) => set((s) => ({ rows: s.rows.map((r) => (r.id === id ? { ...r, ...p } : r)) })),
      copy: (id) => set((s) => (s.rows.length < MAX_ROWS ? { rows: s.rows.flatMap((r) => (r.id === id ? [r, { ...r, id: crypto.randomUUID() }] : [r])) } : s)),
      remove: (id) => set((s) => ({ rows: s.rows.filter((r) => r.id !== id) })),
      clear: () => set({ rows: [] }),
    }),
    { name: "ikea-list", storage: createJSONStorage(() => sessionStorage) },
  ),
);
export const useIkeaReady = () => useSyncExternalStore((cb) => useIkea.persist.onFinishHydration(cb), () => useIkea.persist.hasHydrated(), () => false);
