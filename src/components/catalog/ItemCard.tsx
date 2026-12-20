import Link from "next/link";
import type { Dict, Locale } from "@/i18n/dict";
import type { Item } from "@/lib/catalog/types";
import { AddToCart } from "./AddToCart";
import { ItemImage, snapshot } from "./ItemImage";

export function ItemCard({ it, lang, t }: { it: Item; lang: Locale; t: Dict["catalog"] }) {
  const eur = new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" });
  return (
    <li className="card-link group relative flex snap-start flex-col rounded-[var(--radius-md)] bg-white p-1.5 sm:p-2">
      <div className="relative">
        <ItemImage item={it} className="aspect-square rounded-[var(--radius-sm)]" />
        <span className="badge pointer-events-none absolute left-2 top-2 gap-1.5 bg-white/95 text-ink sm:left-2.5 sm:top-2.5">
          <span className={`h-1.5 w-1.5 rounded-full ${it.inStock ? "bg-ok" : "bg-muted/50"}`} aria-hidden />
          <span className={it.inStock ? "" : "text-muted"}>{it.inStock ? t.inStock : t.onOrder}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3 sm:px-2 sm:pb-1.5">
        <h3 className="line-clamp-2 text-[14px] font-medium leading-snug">
          <Link href={`/${lang}/catalog/p/${it.sku}`} className="after:absolute after:inset-0">{it.name}</Link>
        </h3>
        <p className="tnum mt-1.5 truncate text-xs text-muted">{it.brand && `${it.brand} · `}{t.specs.code} {it.sku}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <p className="tnum min-w-0 text-[16px] font-semibold tracking-tight sm:text-[17px]">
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
