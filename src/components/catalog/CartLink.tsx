"use client";
import { useCart, useCartHydrated, useCartUI } from "@/lib/catalog/cart";

export function CartLink({ label }: { lang?: string; label: string }) {
  const ready = useCartHydrated();
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const n = ready ? count : 0;
  return (
    <button type="button" onClick={() => useCartUI.getState().openCart()} aria-haspopup="dialog" aria-controls="cart-drawer" aria-label={`${label}: ${n}`} className="flex h-11 items-center gap-2 rounded-full bg-white pl-3.5 pr-4 text-sm font-medium text-ink transition-colors hover:bg-[#e9e9e6]">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden>
        <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </svg>
      <span className="tnum">{n > 99 ? "99+" : n}</span>
    </button>
  );
}
