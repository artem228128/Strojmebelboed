import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import type { Item } from "@/lib/catalog/types";
import { AddToCart } from "./AddToCart";
import { ItemImage, snapshot } from "./ItemImage";

export function ItemCard({ it, lang, t }: { it: Item; lang: Locale; t: Dict["catalog"] }) {
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  return (
    <li className="group relative flex snap-start flex-col">
      <div className="relative">
        <ItemImage item={it} className="aspect-square rounded-[var(--radius-sm)]" />
        <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
          <span className={`badge ${it.inStock ? "bg-ok text-white" : "bg-white text-muted"}`}>{it.inStock ? t.inStock : t.onOrder}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <h3 className="line-clamp-2 text-[14px] font-medium leading-snug">
          <Link href={`/${lang}/catalog/p/${it.sku}`} className="after:absolute after:inset-0">{it.name}</Link>
        </h3>
        <p className="tnum mt-1.5 truncate text-xs text-muted">{it.brand && `${it.brand} · `}{t.specs.code} {it.sku}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="tnum min-w-0 text-[17px] font-semibold tracking-tight">
            {it.price === 0 ? t.free : eur.format(it.price)}
            {it.price > 0 && <span className="text-xs font-normal text-muted"> / {it.unit}</span>}
          </p>
          <div className="relative z-10 shrink-0">
            <AddToCart item={snapshot(it)} label={t.add} added={t.added} compact />
          </div>
        </div>
      </div>
    </li>
  );
}
