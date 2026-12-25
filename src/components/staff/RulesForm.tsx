"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import type { PriceTexts } from "@/lib/price-texts";
import { NUMBERS, type NumberKey, type Rules } from "@/lib/pricing/rules";
import { submitRules, type RulesAnswer } from "@/lib/server/price-actions";

type ZoneText = Record<"name" | "from" | "to" | "delivery" | "assembly", string>;
type Form = Record<NumberKey, string> & { method: Rules["method"]; checkedUntil: string; zones: ZoneText[] };
const toForm = (r: Rules): Form => ({
  ...(Object.fromEntries((Object.keys(NUMBERS) as NumberKey[]).map((k) => [k, String(r[k])])) as Record<NumberKey, string>),
  method: r.method,
  checkedUntil: r.checkedUntil ?? "",
  zones: r.zones.map((z) => ({ name: z.name, from: String(z.from), to: String(z.to), delivery: z.delivery === null ? "" : String(z.delivery), assembly: z.assembly === null ? "" : String(z.assembly) })),
});

/** The owner's price rules: change, try out on the example designs, publish. */
export function RulesForm({ lang, x, presets, start, base }: { lang: Locale; x: PriceTexts; presets: Dict["cfg"]["presets"]; start: Rules; base: number }) {
  const [v, setV] = useState(() => toForm(start));
  const [note, setNote] = useState("");
  const [ok, setOk] = useState(false);
  const [res, setRes] = useState<(RulesAnswer & { of: string }) | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, run] = useTransition();
  const router = useRouter();
  const now = JSON.stringify(v);
  // A check only counts for exactly the numbers it was made with.
  const res1 = res?.of === now ? res : null;
  const fresh = res1?.check;
  const send = (publish: boolean) =>
    run(async () => {
      setFailed(false);
      try {
        const answer = await submitRules({ rules: v, base, note, publish, confirmed: ok });
        // The page starts over from the new version and says that it is live.
        if (answer.published) router.replace(`/${lang}/staff/prices?done=1`);
        else setRes({ ...answer, of: now });
      } catch {
        setFailed(true);
      }
    });
  const eur = (n: number) => n.toLocaleString(lang, { style: "currency", currency: "EUR" });
  const pct = (n: number) => n.toLocaleString(lang, { style: "percent", maximumFractionDigits: 1 });
  const err = (field: string) => {
    const e = fresh?.errors.find((y) => y.field === field);
    if (!e) return null;
    const lim = NUMBERS[field as NumberKey];
    return x.errors[e.code].replace("{min}", String(lim?.[0])).replace("{max}", String(lim?.[1]));
  };
  const num = (k: NumberKey) => (
    <div key={k}>
      <label className="label" htmlFor={`f-${k}`}>{x.fields[k]}</label>
      <input id={`f-${k}`} type="number" step="any" min={NUMBERS[k][0]} max={NUMBERS[k][1]} className="field no-spin tnum" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={!!err(k)} aria-describedby={err(k) ? `e-${k}` : undefined} />
      {err(k) && <p id={`e-${k}`} className="mt-1.5 text-xs text-[#9c3b2b]">{err(k)}</p>}
    </div>
  );
  const zone = (i: number, p: Partial<ZoneText>) => setV({ ...v, zones: v.zones.map((z, k) => (k === i ? { ...z, ...p } : z)) });
  const box = "rounded-[var(--radius-lg)] bg-white p-5 sm:p-7";
  const grid = "mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <form className="space-y-4" onSubmit={(e) => (e.preventDefault(), send(false))} noValidate>
      <p className="text-sm text-muted">{x.exVat}</p>
      <section className={box}>
        <h2 className="text-lg font-semibold">{x.method}</h2>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={x.method}>
          {(["markup", "margin"] as const).map((m) => <button key={m} type="button" aria-pressed={v.method === m} className="chip press" onClick={() => setV({ ...v, method: m })}>{m === "markup" ? x.byMarkup : x.byMargin}</button>)}
        </div>
        <div className={grid}>{num(v.method)}{num("fee")}</div>
      </section>
      <section className={box}><h2 className="text-lg font-semibold">{x.production}</h2><div className={grid}>{(["cutPerM", "edgePerM", "drillPerPart", "design", "packaging", "waste"] as const).map(num)}</div></section>
      <section className={box}>
        <h2 className="text-lg font-semibold">{x.service}</h2>
        <div className={grid}>{(["transportBase", "transportPerM3", "assemblyBase", "assemblyShare"] as const).map(num)}</div>
        <h3 className="mt-7 font-medium">{x.zones}</h3>
        <p className="mt-1 max-w-3xl text-sm text-muted">{x.zonesHint}</p>
        <ul className="mt-3 space-y-3">
          {v.zones.map((z, i) => (
            <li key={i} className="rounded-[var(--radius-md)] border border-line p-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto] sm:items-end">
                {([["name", x.zoneName], ["from", x.zoneFrom], ["to", x.zoneTo], ["delivery", x.zoneDelivery], ["assembly", x.zoneAssembly]] as const).map(([k, label]) => (
                  <div key={k} className={k === "name" ? "max-sm:col-span-2" : ""}><label className="label" htmlFor={`z-${i}-${k}`}>{label}</label><input id={`z-${i}-${k}`} className="field tnum" inputMode={k === "name" ? "text" : "decimal"} value={z[k]} onChange={(e) => zone(i, { [k]: k === "name" ? e.target.value : e.target.value.replace(",", ".") })} /></div>
                ))}
                <button type="button" className="btn-ghost max-sm:col-span-2" onClick={() => setV({ ...v, zones: v.zones.filter((_, k) => k !== i) })}>{x.remove}</button>
              </div>
              {err(`zones.${i}`) && <p className="mt-2 text-xs text-[#9c3b2b]">{err(`zones.${i}`)}</p>}
            </li>
          ))}
        </ul>
        <button type="button" className="btn-ghost mt-3" onClick={() => setV({ ...v, zones: [...v.zones, { name: "", from: "", to: "", delivery: "0", assembly: "0" }] })}>+ {x.addZone}</button>
      </section>
      <section className={box}><h2 className="text-lg font-semibold">{x.catalogue}</h2><div className={grid}>{(["uahPerEur", "catalogMarkup"] as const).map(num)}</div></section>
      <section className={box}>
        <h2 className="text-lg font-semibold">{x.limits}</h2>
        <div className={grid}>
          {(["minOrder", "minContribution", "validDays"] as const).map(num)}
          <div><label className="label" htmlFor="f-until">{x.checkedUntil}</label><input id="f-until" type="date" className="field" value={v.checkedUntil} onChange={(e) => setV({ ...v, checkedUntil: e.target.value })} /><p className="mt-1.5 text-xs text-muted">{err("checkedUntil") ?? x.checkedHint}</p></div>
        </div>
      </section>

      {fresh && fresh.examples.length > 0 && (
        <section className={`${box} swap-in`} aria-live="polite">
          <h2 className="text-lg font-semibold">{x.compare}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="tnum w-full min-w-[560px] text-sm">
              <thead className="text-xs text-muted"><tr><th /><th className="py-2 pr-4 text-right font-medium">{x.was}</th><th className="py-2 pr-4 text-right font-medium">{x.willBe}</th><th className="py-2 pr-4 text-right font-medium">{x.diff}</th><th className="py-2 text-right font-medium">{x.left}</th></tr></thead>
              <tbody className="divide-y divide-line">
                {fresh.examples.map((e) => (
                  <tr key={e.type}>
                    <td className="py-2.5 pr-4 font-medium">{presets[e.type as keyof typeof presets] ?? e.type}<span className="block text-xs font-normal text-muted">{e.size} mm</span></td>
                    <td className="py-2.5 pr-4 text-right">{eur(e.before)}</td>
                    <td className="py-2.5 pr-4 text-right">{eur(e.after)}</td>
                    <td className="py-2.5 pr-4 text-right">{pct(e.after / e.before - 1)}</td>
                    <td className={`py-2.5 text-right ${e.low ? "font-medium text-[#9c3b2b]" : ""}`}>{eur(e.left)}<span className="block text-xs">{pct(e.share)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className={`${box} space-y-4`}>
        <div><label className="label" htmlFor="f-note">{x.note}</label><input id="f-note" className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {fresh?.big && <label className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="size-[18px] shrink-0 accent-[var(--ink)]" />{x.confirmBig}</label>}
        <div role="status" className="text-sm empty:hidden">
          {res1?.error === "conflict" ? <p className="text-[#9c3b2b]">{x.conflict}</p>
            : fresh && !fresh.formula ? <p className="text-[#9c3b2b]">{x.formula}</p>
            : fresh?.low ? <p className="text-[#9c3b2b]">{x.low}</p>
            : failed ? <p className="text-[#9c3b2b]">{x.failed}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" disabled={busy} aria-busy={busy}>{x.check}</button>
          <button type="button" className="btn-primary" onClick={() => send(true)} disabled={busy || !fresh || fresh.errors.length > 0 || !fresh.formula || fresh.low || res1?.error === "conflict" || (fresh.big && !ok)}>{x.publish}</button>
        </div>
      </section>
    </form>
  );
}
