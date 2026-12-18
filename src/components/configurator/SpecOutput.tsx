"use client";
import { useMemo, useState } from "react";
import { sheetsOf, shoppingList } from "@/lib/configurator/engine";
import type { MaterialSet } from "@/lib/configurator/materials";
import { KERF, TRIM } from "@/lib/configurator/nesting";
import { partName } from "@/lib/configurator/partName";
import type { Config, HardwareItem, Part } from "@/lib/configurator/types";
import { useCart, useCartUI } from "@/lib/catalog/cart";
import type { Dict } from "@/i18n/dict";
import { Swatch } from "./DecorPicker";

const eur = (v: number, lang: string) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
type View = "parts" | "sheets" | "buy";

/** Edge marks like a cutting list: ━ banded long side, ┃ banded short side. */
function Edges({ p }: { p: Part }) {
  if (!p.edgeL && !p.edgeW) return <span className="text-muted">—</span>;
  return (
    <span className="relative inline-block h-4 w-7 rounded-[2px] border border-dashed border-ink/25 align-middle" aria-label={`${p.edgeL}×L ${p.edgeW}×W`}>
      {p.edgeL >= 1 && <span className="absolute -bottom-px left-0 right-0 h-[2px] bg-oak" />}
      {p.edgeL >= 2 && <span className="absolute -top-px left-0 right-0 h-[2px] bg-oak" />}
      {p.edgeW >= 1 && <span className="absolute -left-px bottom-0 top-0 w-[2px] bg-oak" />}
      {p.edgeW >= 2 && <span className="absolute -right-px bottom-0 top-0 w-[2px] bg-oak" />}
    </span>
  );
}

export function SpecOutput({ c, m, P, H, t, lang, unit }: { c: Config; m: MaterialSet; P: Part[]; H: HardwareItem[]; t: Dict["cfg"]; lang: string; unit: (u: string) => string }) {
  const [view, setView] = useState<View>("parts");
  const [added, setAdded] = useState(false);
  const maps = useMemo(() => sheetsOf(c, m, P), [c, m, P]);
  const shop = useMemo(() => shoppingList(c, m), [c, m]);
  const shopTotal = shop.lines.reduce((a, l) => a + l.qty * l.price, 0);
  const label = (p: Part) => (p.material === "hdf" ? m.hdf.name : (m.boards.find((b) => b.sku === p.material)?.code ?? m.boards.find((b) => b.sku === p.material)?.name ?? p.material));

  const csv = () => {
    const rows = [["#", "part", "material", "sku", "length_mm", "width_mm", "thickness_mm", "qty", "edge_long_sides", "edge_short_sides", "grain"]];
    P.forEach((p, i) => {
      const b = m.boards.find((x) => x.sku === p.material);
      rows.push([String(i + 1), partName(p.name, t), p.material === "hdf" ? m.hdf.name : (b?.name ?? p.material), p.material === "hdf" ? (m.hdf.sku ?? "") : p.material, String(Math.round(p.length)), String(Math.round(p.width)), String(p.thickness), String(p.qty), String(p.edgeL), String(p.edgeW), b && b.group !== "uni" ? "length" : "any"]);
    });
    const body = rows.map((r) => r.map((v) => (/[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`﻿${body}`], { type: "text/csv;charset=utf-8" }));
    a.download = `cutting-list-${c.type}-${c.width}x${c.height}x${c.depth}.csv`;
    a.click();
  };

  const addAll = () => {
    const cart = useCart.getState();
    for (const l of shop.lines) cart.add({ sku: l.sku, name: l.name, price: l.price, unit: unit(l.unit), image: l.image ?? undefined }, Math.ceil(l.qty));
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
    useCartUI.getState().openCart();
  };

  const tab = (v: View, text: string) => (
    <button type="button" onClick={() => setView(v)} aria-pressed={view === v} className={`min-h-10 rounded-full px-4 text-sm transition-colors ${view === v ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
      {text}
    </button>
  );

  return (
    <section className="card mt-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-2xl">{t.spec}</h2>
        <div className="flex flex-wrap gap-1 rounded-full bg-paper p-1">
          {tab("parts", t.out.parts)}
          {tab("sheets", t.out.sheets)}
          {tab("buy", t.out.buy)}
        </div>
      </div>

      {view === "parts" && (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="-mx-5 min-w-0 overflow-x-auto px-5">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="py-1.5">#</th>
                  <th>{t.parts}</th>
                  <th>{t.material}</th>
                  <th>{t.dims}</th>
                  <th className="text-center">{t.out.edges}</th>
                  <th className="text-right">{t.qty}</th>
                </tr>
              </thead>
              <tbody>
                {P.map((p, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1.5 text-muted">{i + 1}</td>
                    <td>{partName(p.name, t)}</td>
                    <td className="max-w-[160px] truncate text-muted">{label(p)}</td>
                    <td className="tnum">{Math.round(p.length)} × {Math.round(p.width)} × {p.thickness}</td>
                    <td className="text-center"><Edges p={p} /></td>
                    <td className="tnum text-right">{p.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" onClick={csv} className="btn-ghost mt-4">{t.out.csv}</button>
          </div>
          <table className="w-full self-start text-sm">
            <caption className="mb-2 text-left font-medium">{t.hardwareTitle}</caption>
            <tbody>
              {H.map((h, i) => (
                <tr key={`${h.id}-${i}`} className="border-t border-line align-top">
                  <td className="py-1.5 pr-3">{h.name}</td>
                  <td className="tnum whitespace-nowrap text-right">{h.qty} {unit(h.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "sheets" && (
        <div className="mt-4 space-y-8">
          <p className="text-xs text-muted">{t.out.kerf.replace("4", String(KERF)).replace("10", String(TRIM))}</p>
          {maps.map((s) => (
            <div key={s.material}>
              <div className="flex flex-wrap items-center gap-3">
                {s.board ? <Swatch b={s.board} className="h-10 w-10 rounded-[8px]" /> : <span className="h-10 w-10 rounded-[8px] bg-[#e9e4da]" />}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.board ? s.board.name : m.hdf.name}</p>
                  <p className="tnum text-xs text-muted">{s.L}×{s.W} mm · {t.out.sheetsN.replace("{n}", String(s.sheets.length))}{s.board && s.board.group !== "uni" ? ` · ↔ ${t.out.grain}` : ""}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {s.sheets.map((sh, k) => (
                  <figure key={k} className="rounded-[var(--radius-md)] border border-line bg-paper/60 p-3">
                    <svg viewBox={`0 0 ${s.L} ${s.W}`} className="block h-auto w-full" role="img" aria-label={t.out.sheetN.replace("{n}", String(k + 1)).replace("{total}", String(s.sheets.length))}>
                      <rect x={0} y={0} width={s.L} height={s.W} fill="#efe9df" stroke="#cfc6b6" strokeWidth={6} />
                      <g transform={`translate(${TRIM} ${TRIM})`}>
                        {sh.placed.map((p, j) => {
                          const part = P[p.id];
                          return (
                            <g key={j}>
                              <rect x={p.x} y={p.y} width={p.w} height={p.h} fill={part.front ? "#d9b991" : "#ffffff"} stroke="#3a352e" strokeWidth={4} />
                              {p.w > 160 && p.h > 90 && (
                                <text x={p.x + p.w / 2} y={p.y + p.h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(90, p.h / 2.4, p.w / 5)} fill="#3a352e" fontFamily="inherit">
                                  {p.id + 1}
                                  {p.w > 520 && p.h > 200 ? ` · ${Math.round(p.rotated ? part.width : part.length)}×${Math.round(p.rotated ? part.length : part.width)}` : ""}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                    <figcaption className="tnum mt-2 flex justify-between text-xs text-muted">
                      <span>{t.out.sheetN.replace("{n}", String(k + 1)).replace("{total}", String(s.sheets.length))}</span>
                      <span>{t.out.used.replace("{p}", String(Math.round(sh.used * 100)))}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === "buy" && (
        <div className="mt-4">
          <p className="max-w-2xl text-sm text-muted">{t.out.buyLead}</p>
          <div className="-mx-5 mt-4 overflow-x-auto px-5">
            <table className="w-full min-w-[520px] text-sm">
              <tbody>
                {shop.lines.map((l) => (
                  <tr key={l.sku} className="border-t border-line">
                    <td className="py-2 pr-3">
                      <span className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-cream">
                          {l.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={l.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                          )}
                        </span>
                        <span className="line-clamp-2">{l.name}</span>
                      </span>
                    </td>
                    <td className="tnum whitespace-nowrap text-right text-muted">{Math.ceil(l.qty)} {unit(l.unit)} × {eur(l.price, lang)}</td>
                    <td className="tnum whitespace-nowrap pl-4 text-right font-medium">{eur(Math.ceil(l.qty) * l.price, lang)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-ink/20">
                  <td className="py-3 font-medium">{t.out.total}</td>
                  <td />
                  <td className="tnum py-3 text-right text-lg font-semibold">{eur(shop.lines.reduce((a, l) => a + Math.ceil(l.qty) * l.price, 0) || shopTotal, lang)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {shop.missing.length > 0 && (
            <p className="mt-3 text-xs text-muted">
              {t.out.missing} {shop.missing.join(" · ")}
            </p>
          )}
          <button type="button" onClick={addAll} disabled={!shop.lines.length} className="btn-primary mt-4">
            {added ? `✓ ${t.out.added}` : t.out.addAll}
          </button>
        </div>
      )}
    </section>
  );
}
