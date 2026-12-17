"use client";
import { useState } from "react";
import { pick, runnerLines } from "@/lib/configurator/engine";
import type { HwOption, MaterialSet, Slot } from "@/lib/configurator/materials";
import type { Config, HardwareItem } from "@/lib/configurator/types";
import type { Dict } from "@/i18n/dict";

const eur = (v: number, lang: string) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
const SHOWN = 4;

function Thumb({ o }: { o: { image: string | null } }) {
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-cream">
      {o.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={o.image} alt="" loading="lazy" className="h-full w-full object-contain p-1 mix-blend-multiply" />
      )}
    </span>
  );
}

function Row({ o, on, onPick, lang, t, unit }: { o: HwOption; on: boolean; onPick: () => void; lang: string; t: Dict["cfg"]; unit: (u: string) => string }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={on}
      className={`flex w-full items-center gap-3 rounded-[12px] border p-2 text-left transition-colors ${on ? "border-ink bg-white" : "border-transparent hover:bg-white"}`}
    >
      <Thumb o={o} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] leading-snug">{o.name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          {o.sku ? (
            <>
              <span className={`h-1.5 w-1.5 rounded-full ${o.inStock ? "bg-ok" : "bg-oak"}`} aria-hidden />
              {o.inStock ? t.mat.inStock : t.mat.onOrder}
            </>
          ) : (
            t.hwx.estimate
          )}
        </span>
      </span>
      <span className="tnum shrink-0 text-right text-[13px] font-medium">
        {eur(o.price, lang)}
        <span className="block text-[11px] font-normal text-muted">{t.hwx.perUnit.replace("{unit}", unit(o.unit))}</span>
      </span>
    </button>
  );
}

function SlotPicker({ slot, m, c, onChange, lang, t, unit }: { slot: Slot; m: MaterialSet; c: Config; onChange: (sku: string) => void; lang: string; t: Dict["cfg"]; unit: (u: string) => string }) {
  const [all, setAll] = useState(false);
  const opts = m.hw[slot];
  const chosen = pick(m, c, slot);
  const list = all ? opts : [chosen, ...opts.filter((o) => o !== chosen)].slice(0, SHOWN);
  return (
    <section>
      <h3 className="mb-1.5 text-sm font-semibold">{t.hwx.slots[slot]}</h3>
      <div className="space-y-1 rounded-[14px] bg-paper p-1">
        {list.map((o, i) => (
          <Row key={`${o.sku ?? "est"}-${i}`} o={o} on={o === chosen} onPick={() => o.sku && onChange(o.sku)} lang={lang} t={t} unit={unit} />
        ))}
      </div>
      {opts.length > SHOWN && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1 min-h-9 text-[13px] font-medium text-oak-dark hover:text-ink">
          {all ? "−" : `${t.mat.more} (${opts.length - SHOWN})`}
        </button>
      )}
    </section>
  );
}

export function HardwarePicker({ m, c, items, onChange, lang, t, unit }: { m: MaterialSet; c: Config; items: HardwareItem[]; onChange: (slot: Slot, value: string) => void; lang: string; t: Dict["cfg"]; unit: (u: string) => string }) {
  const used = [...new Set(items.map((i) => i.id as Slot))];
  const lines = runnerLines(m);
  const runnerLine = lines.find((l) => l.name === c.hw?.runner) ?? lines[0];
  return (
    <div className="space-y-5">
      <p className="text-[13px] leading-relaxed text-muted">{t.hwx.lead}</p>
      {used.length === 0 && <p className="text-sm text-muted">{t.hwx.none}</p>}
      {used.map((slot) =>
        slot === "runner" && lines.length ? (
          <section key={slot}>
            <h3 className="mb-1.5 text-sm font-semibold">{t.hwx.slots.runner}</h3>
            <div className="space-y-1 rounded-[14px] bg-paper p-1">
              {lines.slice(0, 6).map((l) => {
                const on = l === runnerLine;
                const o = l.opts[Math.floor(l.opts.length / 2)];
                return (
                  <button
                    key={l.name}
                    type="button"
                    onClick={() => onChange("runner", l.name)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-[12px] border p-2 text-left transition-colors ${on ? "border-ink bg-white" : "border-transparent hover:bg-white"}`}
                  >
                    <Thumb o={o} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] leading-snug">{l.name}</span>
                      <span className="mt-0.5 block text-xs text-muted">{t.hwx.lengths.replace("{list}", l.opts.map((x) => x.len).join(", "))}</span>
                    </span>
                    <span className="tnum shrink-0 text-[13px] font-medium">{eur(o.price, lang)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <SlotPicker key={slot} slot={slot} m={m} c={c} onChange={(v) => onChange(slot, v)} lang={lang} t={t} unit={unit} />
        ),
      )}
    </div>
  );
}
