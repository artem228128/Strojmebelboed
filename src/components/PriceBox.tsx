import type { Quote } from "@/lib/configurator/types";
import type { Dict, Locale } from "@/i18n/dict";
import { missingText, quoteTexts } from "@/lib/quote-texts";

/** A price with its lines, what is missing from it and how long it stands. */
export function PriceBox({ q, pending, lang, t }: { q: Quote | null; pending?: boolean; lang: Locale; t: Dict["cfg"] }) {
  const x = quoteTexts(lang);
  const eur = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);
  const part = q?.status === "incomplete";
  const label = (k: string) => (k === "fronts" ? x.fronts : t.priceLines[k as keyof typeof t.priceLines] ?? k);
  return (
    <div className={`transition-opacity duration-150 ${pending ? "opacity-45" : ""}`}>
      <dl className="tnum space-y-1.5 text-sm">
        {q?.lines.map((l) => (
          <div key={l.key} className="flex justify-between gap-3">
            <dt className="text-muted">{label(l.key)}</dt>
            <dd>{eur(l.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-2"><dt>{t.net}</dt><dd>{q ? eur(q.net) : "…"}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">{t.vat}</dt><dd>{q ? eur(q.vat) : "…"}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 pt-1">
          <dt className="display text-2xl">{part ? x.subtotal : t.total}</dt>
          <dd className="text-3xl font-semibold tracking-tight">{q ? eur(q.total) : "…"}</dd>
        </div>
      </dl>
      {part && <p className="mt-3 rounded-[var(--radius-sm)] bg-[#f5ebdc] px-3 py-2.5 text-sm text-[#7d4a17]" role="status">{x.without} {missingText(q.missing, lang)}. {x.askFull}</p>}
      {q && (
        <div className="mt-3 space-y-1 text-xs text-muted">
          {q.exclusions.includes("assembly") && <p>{x.noAssembly}</p>}
          {q.exclusions.includes("zone") && <p>{x.zone}</p>}
          {q.exclusions.includes("check") && <p>{x.check}</p>}
          <p>{!part && `${x.validUntil.replace("{d}", new Date(`${q.validUntil}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })).replace(/\.$/, "")}. `}{t.priceNote}</p>
        </div>
      )}
    </div>
  );
}

/** Installation on or off, and where it goes: both change the price. */
export function ServiceFields({ assembly, postcode, onChange, lang, id }: { assembly: boolean; postcode: string; onChange: (p: { assembly?: boolean; postcode?: string }) => void; lang: Locale; id: string }) {
  const x = quoteTexts(lang);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
        <input type="checkbox" checked={assembly} onChange={(e) => onChange({ assembly: e.target.checked })} className="size-[18px] accent-[var(--ink)]" />
        {x.assembly}
      </label>
      <label className="flex items-center gap-2 text-sm" htmlFor={id}>
        <span className="text-muted">{x.postcode}</span>
        <input id={id} value={postcode} onChange={(e) => onChange({ postcode: e.target.value })} maxLength={7} autoComplete="postal-code" placeholder="1012 AB" className="field !min-h-10 !w-[104px]" />
      </label>
    </div>
  );
}
