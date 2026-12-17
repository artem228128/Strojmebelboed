"use client";
import { useMemo, useState } from "react";
import type { Board, Group, MaterialSet } from "@/lib/configurator/materials";
import type { Dict } from "@/i18n/dict";

const PAGE = 24;
const GROUPS: Group[] = ["uni", "wood", "stone", "fantasy"];

/** The decor part of a board's name: "Egger W980 Platinum white" → "W980 Platinum white". */
export function shortName(b: Board) {
  const i = b.brand ? b.name.toLowerCase().indexOf(b.brand.toLowerCase()) : -1;
  const rest = i >= 0 ? b.name.slice(i + b.brand.length) : b.name;
  return rest.replace(/\(?\s*(товщина|thickness|dikte|grosor|толщина)[^)]*\)?/i, "").replace(/\d{4}\s*[хx×]\s*\d{3,4}\s*[хx×]\s*[\d.,-]+\s*(мм|mm)?/i, "").replace(/\s{2,}/g, " ").trim() || b.name;
}

const eur = (v: number, lang: string) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);

/** A decor photo at swatch size, from the image optimiser when there is a photo. */
export function Swatch({ b, className = "" }: { b: Board; className?: string }) {
  return (
    <span className={`relative block overflow-hidden bg-cream ${className}`} style={{ background: b.color }}>
      {b.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      )}
    </span>
  );
}

export function DecorPicker({ m, label, usage, value, onChange, t, lang }: { m: MaterialSet; label: string; usage: "body" | "front"; value: string; onChange: (sku: string) => void; t: Dict["cfg"]; lang: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<Group | "">("");
  const [kind, setKind] = useState<"" | "chip" | "mdf">("");
  const [brand, setBrand] = useState("");
  const [stock, setStock] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const current = m.boards.find((b) => b.sku === value) ?? m.boards[0];

  const pool = useMemo(() => m.boards.filter((b) => b.usage.includes(usage)), [m, usage]);
  const brands = useMemo(() => [...new Set(pool.map((b) => b.brand).filter(Boolean))].sort(), [pool]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return pool
      .filter(
        (b) =>
          (!group || b.group === group) &&
          (!kind || b.kind === kind) &&
          (!brand || b.brand === brand) &&
          (!stock || b.inStock) &&
          (!needle || b.name.toLowerCase().includes(needle) || b.code?.toLowerCase().includes(needle) || b.sku === needle),
      )
      .sort((a, b) => Number(!!b.edge && !b.edge.near) - Number(!!a.edge && !a.edge.near) || Number(!!b.image) - Number(!!a.image) || a.brand.localeCompare(b.brand) || (a.code ?? "").localeCompare(b.code ?? ""));
  }, [pool, q, group, kind, brand, stock]);

  const reset = () => setShown(PAGE);
  const chip = (on: boolean) => `inline-flex min-h-9 items-center rounded-full border px-3 text-[13px] transition-colors ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`;
  const edge = current.edge?.[usage] ?? current.edge?.body;

  return (
    <div>
      <span className="label">{label}</span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`group flex w-full items-center gap-3 rounded-[var(--radius-md)] border bg-white p-2 pr-3 text-left transition-colors hover:border-ink/30 ${open ? "border-ink" : "border-line"}`}
      >
        <Swatch b={current} className="h-16 w-16 shrink-0 rounded-[10px]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{shortName(current)}</span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {[current.brand, current.code, `${current.L}×${current.W}×${current.T}`].filter(Boolean).join(" · ")}
          </span>
          <span className="mt-1 flex items-center gap-2 text-xs">
            <span className="tnum font-medium">{eur(current.price, lang)}</span>
            <span className="text-muted">{t.mat.perSheet}</span>
            <span className={`h-1.5 w-1.5 rounded-full ${current.inStock ? "bg-ok" : "bg-oak"}`} aria-hidden />
            <span className="text-muted">{current.inStock ? t.mat.inStock : t.mat.onOrder}</span>
          </span>
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {m.real && (
        <p className="mt-1.5 truncate text-xs text-muted">
          {t.mat.edge}: {edge ? `${edge.name}${current.edge?.near ? ` (${t.mat.edgeNear})` : ""}` : t.mat.edgeNone}
        </p>
      )}

      {open && (
        <div className="mt-3 rounded-[var(--radius-md)] border border-line bg-paper/60 p-3">
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              reset();
            }}
            placeholder={t.mat.search}
            aria-label={t.mat.search}
            className="field !min-h-10 !bg-white"
          />
          <div className="no-scrollbar -mx-3 mt-2.5 flex gap-1.5 overflow-x-auto px-3">
            {(["", ...GROUPS] as const).map((g) => (
              <button key={g || "all"} type="button" className={chip(group === g)} onClick={() => (setGroup(g), reset())}>
                {g ? t.mat.groups[g] : t.mat.all}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {usage === "front" &&
              (["", "chip", "mdf"] as const).map((k) => (
                <button key={k || "any"} type="button" className={chip(kind === k)} onClick={() => (setKind(k), reset())}>
                  {k ? t.mat[k] : t.mat.all}
                </button>
              ))}
            {brands.length > 1 && (
              <select value={brand} onChange={(e) => (setBrand(e.target.value), reset())} aria-label={t.mat.allBrands} className="min-h-9 rounded-full border border-line bg-white px-3 text-[13px]">
                <option value="">{t.mat.allBrands}</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            )}
            <label className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-2 text-[13px] text-muted">
              <input type="checkbox" checked={stock} onChange={(e) => (setStock(e.target.checked), reset())} className="h-4 w-4 accent-[var(--ink)]" />
              {t.mat.onlyStock}
            </label>
          </div>
          <p className="tnum mt-2 text-xs text-muted">{t.mat.found.replace("{n}", String(list.length))}</p>
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{t.mat.empty}</p>
          ) : (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {list.slice(0, shown).map((b) => (
                <li key={b.sku}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(b.sku);
                      setOpen(false);
                    }}
                    title={`${b.name} · ${eur(b.price, lang)}`}
                    aria-pressed={b.sku === value}
                    className={`group/sw block w-full overflow-hidden rounded-[10px] border bg-white text-left transition-[border-color,transform] hover:-translate-y-0.5 ${b.sku === value ? "border-oak ring-2 ring-oak/30" : "border-line hover:border-ink/30"}`}
                  >
                    <Swatch b={b} className="aspect-square w-full" />
                    <span className="block px-1.5 pb-1.5 pt-1">
                      <span className="line-clamp-2 block min-h-[2.4em] text-[11px] leading-tight">{shortName(b)}</span>
                      <span className="tnum block text-[11px] text-muted">{eur(b.price, lang)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {list.length > shown && (
            <button type="button" onClick={() => setShown(shown + PAGE)} className="btn-ghost mt-3 w-full">
              {t.mat.more}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
