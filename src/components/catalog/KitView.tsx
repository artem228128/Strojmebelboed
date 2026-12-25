"use client";
import Link from "next/link";
import { useState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { useCart, useCartUI } from "@/lib/catalog/cart";
import { kitState, type KitLine } from "@/lib/kits/model";
import type { KitTexts } from "@/lib/kits/texts";
import { Qty } from "./Qty";

export function KitView({ lang, name, parts, x, t, onRequest }: { lang: Locale; name: string; parts: KitLine[]; x: KitTexts; t: Dict["catalog"]; onRequest: string }) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [count, setCount] = useState(1);
  const s = kitState(parts, off, count);
  const eur = (v: number) => v.toLocaleString(lang, { style: "currency", currency: "EUR" });
  const names = s.removed.map((k) => parts.find((p) => p.sku === k)!.name).join(", ");
  const add = () => {
    const cart = useCart.getState();
    parts.forEach((p, i) => {
      if (s.lines[i].included) cart.add({ sku: p.sku, name: p.name, price: p.price, unit: p.unit, image: p.image }, s.lines[i].qty);
    });
    useCartUI.getState().openCart();
  };
  return (
    <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <section className="card p-5 sm:p-7" aria-labelledby="k-c">
        <h2 id="k-c" className="text-xl font-semibold">{x.contents}</h2>
        <ul className="mt-3 divide-y divide-line">
          {parts.map((p, i) => (
            <li key={p.sku}>
              <label className={`flex cursor-pointer items-center gap-3 py-3 sm:gap-4 ${s.lines[i].included ? "" : "opacity-55"}`}>
                <input type="checkbox" checked={s.lines[i].included} disabled={!p.found} onChange={(e) => setOff((cur) => { const n = new Set(cur); if (e.target.checked) n.delete(p.sku); else n.add(p.sku); return n; })} className="size-[18px] shrink-0 accent-[var(--ink)]" />
                {p.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" loading="lazy" className="size-14 shrink-0 rounded-[var(--radius-sm)] object-contain mix-blend-multiply max-sm:hidden" />
                )}
                <span className="min-w-0 flex-1 text-[15px]">
                  {p.name}
                  <span className="mt-0.5 block text-xs text-muted">{[p.sku, p.required ? x.required : x.optional, p.found ? (p.inStock ? t.inStock : t.onOrder) : null, p.note].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="tnum shrink-0 text-right text-sm"><span className="block text-muted">{s.lines[i].qty} {p.unit}</span>{p.found && eur(p.price * s.lines[i].qty)}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      <aside className="card space-y-4 p-5 sm:p-6 lg:sticky lg:top-28" aria-label={name}>
        <div className="flex items-center justify-between gap-3 text-sm">{x.sets}<Qty size="sm" min={1} max={99} value={count} onChange={setCount} labels={{ qty: x.sets, dec: t.drawer.decrease, inc: t.drawer.increase }} /></div>
        <div aria-live="polite">
          <p className="tnum text-3xl font-semibold tracking-tight">{s.total === null ? onRequest : eur(s.total)}</p>
          {s.total !== null && <p className="mt-0.5 text-sm text-muted">{t.incl}</p>}
          {s.removed.length > 0 && <p className="mt-3 rounded-[var(--radius-sm)] bg-[#f6e6e1] px-3 py-2.5 text-sm text-[#8a3324]">{x.removed.replace("{x}", names)}</p>}
          {s.gone.length > 0 && <p className="mt-3 rounded-[var(--radius-sm)] bg-[#f5ebdc] px-3 py-2.5 text-sm text-[#7d4a17]">{x.gone}</p>}
          {s.total !== null && s.onOrder.length > 0 && <p className="mt-3 text-sm text-muted">{x.onOrder}</p>}
        </div>
        <button type="button" className="btn-primary btn-lg w-full" disabled={s.total === null} onClick={add}>{x.add}</button>
        <Link href={`/${lang}/services#request`} className="btn-ghost w-full">{x.ask}</Link>
      </aside>
    </div>
  );
}
