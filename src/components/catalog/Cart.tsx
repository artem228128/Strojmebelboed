"use client";
import { useMe } from "@/components/auth/useMe";
import Link from "next/link";
import { useState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { useCart, useCartHydrated } from "@/lib/catalog/cart";
import { PRICING } from "@/lib/configurator/catalog";
import { ItemImage } from "./ItemImage";

export function Cart({ lang, t }: { lang: Locale; t: Dict }) {
  const me = useMe().user;
  const c = t.catalog;
  const { lines, setQty, remove, clear } = useCart();
  const ready = useCartHydrated();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  if (!ready) return <div className="mt-10 h-40" />;
  if (state === "sent") return <p className="card mt-10 p-8 text-lg" role="status">{c.orderSent}</p>;
  const rows = lines.map((l) => ({ ...l, p: l.item })).filter((r) => r.p);
  if (!rows.length)
    return (
      <div className="card mt-10 p-10">
        <p className="text-muted">{c.cartEmpty}</p>
        <Link href={`/${lang}/catalog`} className="btn-primary mt-6">{c.toCatalog} <span className="arrow" aria-hidden>→</span></Link>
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
    <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
      <ul className="card divide-y divide-line self-start lg:col-span-7">
        {rows.map(({ sku, qty, p }) => (
          <li key={sku} className="flex gap-4 p-5">
            <ItemImage item={{ ...p!, images: p!.image ? [p!.image] : [] }} className="h-20 w-20 shrink-0 rounded-[var(--radius-sm)] border border-line" />
            <div className="min-w-0 flex-1">
              <Link href={`/${lang}/catalog/p/${sku}`} className="link font-medium">{p!.name}</Link>
              <p className="tnum mt-1 text-sm text-muted">{c.specs.code} {sku} · {eur.format(p!.price)} / {p!.unit}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-muted">
                  {c.qty}
                  <input type="number" min={1} max={9999} value={qty} onChange={(e) => setQty(sku, Number(e.target.value))} className="field tnum !min-h-9 !w-20 !py-1" />
                </label>
                <button type="button" onClick={() => remove(sku)} className="text-sm text-muted underline-offset-4 hover:text-[#9c3b2b] hover:underline">{c.remove}</button>
              </div>
            </div>
            <p className="tnum shrink-0 font-medium">{eur.format(p!.price * qty)}</p>
          </li>
        ))}
      </ul>
      <div className="lg:col-span-5">
        <dl className="card space-y-2 p-6 text-[15px]">
          <div className="flex justify-between text-muted"><dt>{c.net}</dt><dd className="tnum">{eur.format(net)}</dd></div>
          <div className="flex justify-between text-muted"><dt>{c.vat}</dt><dd className="tnum">{eur.format(total - net)}</dd></div>
          <div className="flex items-end justify-between border-t border-line pt-3"><dt>{c.subtotal}</dt><dd className="display tnum text-3xl">{eur.format(total)}</dd></div>
          <p className="pt-1 text-sm text-muted">{c.delivery}</p>
        </dl>
        <form key={me?.id ?? "anon"} onSubmit={submit} className="card mt-5 grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
          <div><label className="label" htmlFor="o-name">{t.cfg.name}</label><input id="o-name" name="name" defaultValue={me?.name} required autoComplete="name" className="field" /></div>
          <div><label className="label" htmlFor="o-email">{t.cfg.email}</label><input id="o-email" name="email" defaultValue={me?.email} type="email" required autoComplete="email" spellCheck={false} className="field" /></div>
          <div><label className="label" htmlFor="o-phone">{t.cfg.phone}</label><input id="o-phone" name="phone" defaultValue={me?.phone ?? ""} type="tel" autoComplete="tel" className="field" /></div>
          <div><label className="label" htmlFor="o-city">{t.studio.city}</label><input id="o-city" name="city" autoComplete="address-level2" className="field" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="o-msg">{t.studio.wishes}</label><textarea id="o-msg" name="message" rows={3} className="field" /></div>
          <button type="submit" disabled={state === "sending"} className="btn-primary btn-lg sm:col-span-2">{state === "sending" ? "…" : c.order}</button>
          {state === "error" && <p className="text-sm text-[#9c3b2b] sm:col-span-2" role="alert">{t.ai.error}</p>}
        </form>
      </div>
    </div>
  );
}
