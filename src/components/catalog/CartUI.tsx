"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { useCart, useCartHydrated, useCartUI } from "@/lib/catalog/cart";
import type { CartItem } from "@/lib/catalog/types";
import { ItemImage } from "./ItemImage";
import { Arrow } from "@/components/Arrow";

type T = Dict["catalog"];

/** The cart that slides in from the right, and the "added to cart" notice. Mounted once in the layout. */
export function CartUI({ lang, t }: { lang: Locale; t: T }) {
  return (
    <>
      <CartDrawer lang={lang} t={t} />
      <AddedToast lang={lang} t={t} />
    </>
  );
}

const thumb = (it: CartItem) => ({ ...it, images: it.image ? [it.image] : [] });

function CartDrawer({ lang, t }: { lang: Locale; t: T }) {
  const open = useCartUI((s) => s.open);
  const close = useCartUI((s) => s.closeCart);
  const ready = useCartHydrated();
  const { lines, setQty, remove } = useCart();
  const pathname = usePathname();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);

  // Navigating (checkout, a product link) closes the drawer.
  useEffect(() => {
    useCartUI.getState().closeCart();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    root.style.paddingRight = gap ? `${gap}px` : "";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prevOverflow;
      root.style.paddingRight = "";
      document.removeEventListener("keydown", onKey);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open, close]);

  const rows = ready ? lines : [];
  const count = rows.reduce((n, l) => n + l.qty, 0);
  const total = rows.reduce((s, l) => s + l.item.price * l.qty, 0);

  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} inert={!open}>
      <div onClick={close} className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} aria-hidden />
      <aside
        id="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-paper shadow-[-30px_0_60px_-30px_rgba(0,0,0,.35)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] sm:inset-y-2 sm:right-2 sm:rounded-[var(--radius-lg)] ${open ? "translate-x-0" : "translate-x-[105%]"}`}
      >
        <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <h2 id="cart-drawer-title" className="display text-3xl">
            {t.cartTitle} {count > 0 && <sup className="tnum align-super text-base font-medium text-muted">{count}</sup>}
          </h2>
          <button ref={closeBtn} type="button" onClick={close} aria-label={t.drawer.close} className="grid h-11 w-11 place-items-center rounded-full bg-white transition-colors hover:bg-[#e9e9e6]">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 5l10 10M15 5L5 15" /></svg>
          </button>
        </header>

        {rows.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-white text-muted">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
            </div>
            <p className="text-muted">{t.cartEmpty}</p>
            <Link href={`/${lang}/catalog`} className="btn-primary" onClick={close}>{t.toCatalog}</Link>
          </div>
        ) : (
          <>
            <ul className="no-scrollbar flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-3 sm:px-4">
              {rows.map((l) => (
                <li key={l.sku} className="flex gap-3 rounded-[var(--radius-md)] bg-white p-3">
                  <ItemImage item={thumb(l.item)} className="h-20 w-20 shrink-0 rounded-[var(--radius-sm)] border border-line" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start gap-2">
                      <Link href={`/${lang}/catalog/p/${l.sku}`} className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug hover:underline">{l.item.name}</Link>
                      <button type="button" onClick={() => remove(l.sku)} aria-label={`${t.remove}: ${l.item.name}`} className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink">
                        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M4 6h12M8 6V4.5h4V6M6 6l.7 10h6.6L14 6" /></svg>
                      </button>
                    </div>
                    <p className="tnum mt-0.5 text-xs text-muted">{eur(l.item.price)} / {l.item.unit}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center rounded-full border border-line">
                        <button type="button" onClick={() => (l.qty > 1 ? setQty(l.sku, l.qty - 1) : remove(l.sku))} aria-label={t.drawer.decrease} className="grid h-8 w-8 place-items-center rounded-full hover:bg-paper">−</button>
                        <span className="tnum w-8 text-center text-sm font-medium" aria-live="polite">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.sku, l.qty + 1)} aria-label={t.drawer.increase} className="grid h-8 w-8 place-items-center rounded-full hover:bg-paper">+</button>
                      </div>
                      <p className="tnum text-[15px] font-semibold">{eur(l.item.price * l.qty)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-line px-5 pb-5 pt-4 sm:px-6">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted">{t.subtotal}</span>
                <span className="tnum text-2xl font-semibold tracking-tight">{eur(total)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{t.delivery}</p>
              <Link href={`/${lang}/cart`} className="btn-primary btn-lg btn-arrow mt-4 w-full" onClick={close}>
                {t.drawer.checkout}
                <span className="ar" aria-hidden><Arrow /></span>
              </Link>
              <button type="button" onClick={close} className="mt-2 w-full py-2 text-sm text-muted hover:text-ink">{t.drawer.continueShopping}</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function AddedToast({ lang, t }: { lang: Locale; t: T }) {
  const toast = useCartUI((s) => s.toast);
  const dismiss = useCartUI((s) => s.dismiss);
  const openCart = useCartUI((s) => s.openCart);
  const hovering = useRef(false);

  useEffect(() => {
    if (!toast) return;
    const id = setInterval(() => !hovering.current && dismiss(), 4000);
    return () => clearInterval(id);
  }, [toast, dismiss]);

  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-3 z-[65] flex justify-end sm:inset-x-auto sm:bottom-6 sm:right-6">
      {toast && (
        <div
          key={toast.key}
          onMouseEnter={() => (hovering.current = true)}
          onMouseLeave={() => (hovering.current = false)}
          className="toast-in pointer-events-auto relative flex w-full gap-3 rounded-[var(--radius-md)] bg-walnut p-3 text-white shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] sm:w-[400px]"
        >
          <ItemImage item={thumb(toast.item)} className="h-16 w-16 shrink-0 rounded-[10px]" />
          <div className="min-w-0 flex-1 pr-7">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#8fd39f]">
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
              {t.drawer.toast}{toast.qty > 1 ? ` · ${toast.qty}` : ""}
            </p>
            <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug">{toast.item.name}</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="tnum text-sm text-white/70">{eur(toast.item.price)}</p>
              <button type="button" onClick={openCart} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-[#e9e9e6]">
                {t.drawer.openCart}
              </button>
            </div>
          </div>
          <button type="button" onClick={dismiss} aria-label={t.drawer.close} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M5 5l10 10M15 5L5 15" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
