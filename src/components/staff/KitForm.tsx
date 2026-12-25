"use client";
import { useState, useTransition } from "react";
import { LOCALES, type Locale } from "@/i18n/dict";
import type { PriceTexts } from "@/lib/price-texts";
import { submitKit, type KitAnswer } from "@/lib/server/price-actions";

type Texts = Partial<Record<Locale, string>>;
export function KitForm({ lang, x, id, ...start }: { lang: Locale; x: PriceTexts; id: string; names: Texts; texts: Texts; parts: string; active: boolean }) {
  const [v, setV] = useState(start);
  const [res, setRes] = useState<KitAnswer>(null);
  const [busy, run] = useTransition();
  return (
    <form
      className="space-y-5 rounded-[var(--radius-lg)] bg-white p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => setRes(await submitKit({ id, lang, ...v })));
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {LOCALES.map((l) => (
          <div key={l} className="space-y-3">
            <div><label className="label" htmlFor={`k-n-${l}`}>{x.name}, {l.toUpperCase()}</label><input id={`k-n-${l}`} className="field" maxLength={200} value={v.names[l] ?? ""} onChange={(e) => setV({ ...v, names: { ...v.names, [l]: e.target.value } })} /></div>
            <div><label className="label" htmlFor={`k-t-${l}`}>{x.text}, {l.toUpperCase()}</label><textarea id={`k-t-${l}`} className="field" rows={3} maxLength={2000} value={v.texts[l] ?? ""} onChange={(e) => setV({ ...v, texts: { ...v.texts, [l]: e.target.value } })} /></div>
          </div>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="k-p">{x.parts}</label>
        <textarea id="k-p" className="field tnum" rows={8} spellCheck={false} value={v.parts} onChange={(e) => setV({ ...v, parts: e.target.value })} aria-describedby="k-ph" />
        <p id="k-ph" className="mt-1.5 text-xs text-muted">{x.partsHint}</p>
      </div>
      <label className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" className="size-[18px] accent-[var(--ink)]" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} />{x.visible}</label>
      {res && (
        <div className="text-sm text-[#9c3b2b]" role="alert">
          {res.empty && <p>{x.needKit}</p>}
          {res.errors.map((e) => <p key={`${e.line}${e.code}`}>{x.line} {e.line}: {x.kitErr[e.code]}</p>)}
        </div>
      )}
      <button className="btn-primary" disabled={busy} aria-busy={busy}>{x.save}</button>
    </form>
  );
}
