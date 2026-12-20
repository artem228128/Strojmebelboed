"use client";
import { useMe } from "@/components/auth/useMe";
import Link from "next/link";
import { useState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { useCart, useCartHydrated } from "@/lib/catalog/cart";
import { PRICING } from "@/lib/configurator/catalog";
import { ItemImage } from "./ItemImage";
import { Qty } from "./Qty";
import { Arrow } from "@/components/Arrow";

export function Cart({ lang, t }: { lang: Locale; t: Dict }) {
  const me = useMe().user;
  const c = t.catalog;
  const { lines, setQty, remove, clear } = useCart();
  const ready = useCartHydrated();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  if (!ready) return <div className="mt-10 h-40" />;
  if (state === "sent")
    return (
      <div className="card swap-in mt-10 flex flex-col items-start gap-5 p-8 sm:p-10" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ok text-white" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l4 4 8-9" /></svg>
        </span>
        <p className="max-w-xl text-lg">{c.orderSent}</p>
        <Link href={`/${lang}/catalog`} className="btn-ghost btn-arrow">{c.toCatalog} <span className="ar" aria-hidden><Arrow /></span></Link>
      </div>
    );
  const rows = lines.map((l) => ({ ...l, p: l.item })).filter((r) => r.p);
  if (!rows.length)
    return (
      <div className="card mt-10 flex flex-col items-center gap-5 px-6 py-14 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-paper text-muted" aria-hidden>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
        </span>
        <p className="text-muted">{c.cartEmpty}</p>
        <Link href={`/${lang}/catalog`} className="btn-primary btn-arrow">{c.toCatalog} <span className="ar" aria-hidden><Arrow /></span></Link>
      </div>
    );
  const total = rows.reduce((s, r) => s + r.p!.price * r.qty, 0);
  const net = total / (1 + PRICING.vat);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "order", name: f.get("name"), email: f.get("email"), phone: f.get("phone"), city: f.get("city"), message: f.get("message"), order: rows.map((r) => ({ sku: r.sku, name: r.p!.name, qty: r.qty, price: r.p!.price })) }),
      });
      if (res.ok) {
        clear();
        setState("sent");
      } else setState("error");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 lg:grid-cols-12 lg:gap-10">
      <ul className="card divide-y divide-line self-start lg:col-span-7">
        {rows.map(({ sku, qty, p }) => (
          <li key={sku} className="flex gap-3 p-4 sm:gap-4 sm:p-5">
            <ItemImage item={{ ...p!, images: p!.image ? [p!.image] : [] }} className="h-20 w-20 shrink-0 rounded-[var(--radius-sm)] sm:h-24 sm:w-24" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start gap-2">
                <Link href={`/${lang}/catalog/p/${sku}`} className="link line-clamp-2 min-w-0 flex-1 self-start text-[15px] font-medium leading-snug">{p!.name}</Link>
                <button type="button" onClick={() => remove(sku)} aria-label={`${c.remove}: ${p!.name}`} className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-150 hover:bg-paper hover:text-[#9c3b2b] active:scale-90">
                  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 6h12M8 6V4.5h4V6M6 6l.7 10h6.6L14 6" /></svg>
                </button>
              </div>
              <p className="tnum mt-1 text-sm text-muted">{c.specs.code} {sku} · {eur.format(p!.price)} / {p!.unit}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3">
                <Qty size="sm" value={qty} onChange={(n) => setQty(sku, n)} labels={{ qty: c.qty, dec: t.catalog.drawer.decrease, inc: t.catalog.drawer.increase }} />
                <p className="tnum font-semibold">{eur.format(p!.price * qty)}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
        <dl className="card space-y-2 p-6 text-[15px]">
          <div className="flex justify-between text-muted"><dt>{c.net}</dt><dd className="tnum">{eur.format(net)}</dd></div>
          <div className="flex justify-between text-muted"><dt>{c.vat}</dt><dd className="tnum">{eur.format(total - net)}</dd></div>
          <div className="flex items-end justify-between border-t border-line pt-3"><dt>{c.subtotal}</dt><dd className="tnum text-3xl font-semibold tracking-tight">{eur.format(total)}</dd></div>
          <p className="pt-1 text-sm text-muted">{c.delivery}</p>
        </dl>
        <form key={me?.id ?? "anon"} onSubmit={submit} className="card mt-5 grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <div><label className="label" htmlFor="o-name">{t.cfg.name}</label><input id="o-name" name="name" defaultValue={me?.name} required autoComplete="name" className="field" /></div>
          <div><label className="label" htmlFor="o-email">{t.cfg.email}</label><input id="o-email" name="email" defaultValue={me?.email} type="email" required autoComplete="email" spellCheck={false} className="field" /></div>
          <div><label className="label" htmlFor="o-phone">{t.cfg.phone}</label><input id="o-phone" name="phone" defaultValue={me?.phone ?? ""} type="tel" autoComplete="tel" className="field" /></div>
          <div><label className="label" htmlFor="o-city">{t.studio.city}</label><input id="o-city" name="city" autoComplete="address-level2" className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="o-msg">{t.studio.wishes}</label><textarea id="o-msg" name="message" rows={3} className="field" /></div>
          <button type="submit" disabled={state === "sending"} aria-busy={state === "sending"} className="btn-primary btn-lg btn-arrow !justify-between !whitespace-normal pl-6 text-left leading-tight sm:col-span-2">
            {c.order}
            <span className="ar" aria-hidden>
              {state === "sending" ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Arrow />}
            </span>
          </button>
          {state === "error" && <p className="text-sm text-[#9c3b2b] sm:col-span-2" role="alert">{t.ai.error}</p>}
        </form>
      </div>
    </div>
  );
}
