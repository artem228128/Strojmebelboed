"use client";
import { useEffect, useMemo, useState } from "react";
import { DecorPicker } from "@/components/configurator/DecorPicker";
import { PriceBox, ServiceFields } from "@/components/PriceBox";
import { Qty } from "@/components/catalog/Qty";
import { Arrow } from "@/components/Arrow";
import { Select } from "@/components/ui/Select";
import type { Dict, Locale } from "@/i18n/dict";
import type { Board, MaterialSet } from "@/lib/configurator/materials";
import type { Quote } from "@/lib/configurator/types";
import { OPENINGS, SERIES, SIDES, SIZES, isDrilled, isStandard, partsOf, type FrontPart, type Row, type RowStatus, type RowWhy, type Series } from "@/lib/ikea/model";
import { MAX_ROWS, startRow, useIkea, useIkeaReady } from "@/lib/ikea/store";
import { SERIES_NAME, ikeaTexts } from "@/lib/ikea/texts";

interface Result { rows: { id: string; status: RowStatus; why: RowWhy }[]; quote: Quote | null }
const DOT: Record<RowStatus, string> = { ready: "bg-ok", check: "bg-oak", manual: "bg-[#9c3b2b]" };
const FREE: Record<string, { w: number; h: number }> = { panel: { w: 600, h: 800 }, filler: { w: 80, h: 800 }, plinth: { w: 2000, h: 80 }, top: { w: 1200, h: 400 } };

/** A list of fronts for IKEA frames, checked and priced by the server as it grows. */
export function IkeaBuilder({ lang, t }: { lang: Locale; t: Pick<Dict, "cfg" | "catalog"> }) {
  const x = useMemo(() => ikeaTexts(lang), [lang]);
  const ready = useIkeaReady();
  const s = useIkea();
  const [boards, setBoards] = useState<MaterialSet | null>(null);
  const [res, setRes] = useState<{ body: string; data: Result | null } | null>(null);
  const some = ready && s.rows.length > 0;

  // The decors are loaded with the first row: most visitors to this page only send a plan.
  useEffect(() => {
    if (!some || boards) return;
    let off = false;
    fetch(`/api/cfg/fronts?lang=${lang}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ real: boolean; boards: Board[] }>) : null))
      .then((d) => {
        if (off || !d?.boards.length) return;
        setBoards(d as unknown as MaterialSet);
        const st = useIkea.getState();
        // Start with a plain board that is in stock and has its own edge band.
        if (!d.boards.some((b) => b.sku === st.decor)) st.put({ decor: (d.boards.find((b) => b.inStock && b.group === "uni" && b.edge && !b.edge.near) ?? d.boards[0]).sku });
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [some, boards, lang]);

  const body = some && s.decor ? JSON.stringify({ decor: s.decor, rows: s.rows, assembly: s.assembly, postcode: s.postcode }) : "";
  useEffect(() => {
    if (!body) return;
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      const data = await fetch("/api/estimates/ikea", { method: "POST", headers: { "content-type": "application/json" }, body, signal: ctl.signal }).then((r) => (r.ok ? (r.json() as Promise<Result>) : null)).catch(() => null);
      if (!ctl.signal.aborted) setRes({ body, data });
    }, 250);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [body]);

  const pending = !!body && res?.body !== body;
  const stateOf = new Map(res?.data?.rows.map((r) => [r.id, r]));
  const count = (f: (st: RowStatus | undefined) => boolean) => s.rows.filter((r) => f(stateOf.get(r.id)?.status)).reduce((a, r) => a + r.qty, 0);
  const steps = { qty: x.ui.qty, dec: t.catalog.drawer.decrease, inc: t.catalog.drawer.increase };

  return (
    <section id="fronts" className="mt-12 scroll-mt-28 lg:mt-16" aria-labelledby="ik-title">
      <h2 id="ik-title" className="display text-[clamp(28px,2vw+16px,44px)]">{x.ui.title}</h2>
      <p className="mt-2 max-w-2xl text-pretty text-muted">{x.ui.lead}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {SERIES.map((k) => (
          <button key={k} type="button" className="chip press" disabled={!ready || s.rows.length >= MAX_ROWS} onClick={() => s.add(startRow(k))}>+ {SERIES_NAME[k]}</button>
        ))}
        <a href="#request" className="ml-2 text-sm underline underline-offset-4 hover:text-oak-dark">{x.ui.havePlan}</a>
      </div>

      {some && (
        <div className="swap-in mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div>
            <ol className="space-y-3">
              {s.rows.map((r, i) => <RowCard key={r.id} n={i + 1} r={r} x={x} state={pending ? undefined : stateOf.get(r.id)} steps={steps} full={s.rows.length >= MAX_ROWS} />)}
            </ol>
            {s.rows.length < MAX_ROWS ? (
              <button type="button" className="btn-ghost mt-3 w-full" onClick={() => s.add(startRow(s.rows[s.rows.length - 1].series))}>+ {x.ui.add}</button>
            ) : (
              <p className="mt-3 text-sm text-muted">{x.ui.max}</p>
            )}
          </div>

          <div className="card space-y-5 p-5 lg:sticky lg:top-28">
            {boards ? <DecorPicker m={boards} label={x.ui.decor} usage="front" value={s.decor} onChange={(v) => s.put({ decor: v })} t={t.cfg} lang={lang} /> : <div className="skel h-24" />}
            <div className="border-t border-line pt-3"><ServiceFields id="ik-pc" assembly={s.assembly} postcode={s.postcode} onChange={s.put} lang={lang} /></div>
            <div aria-live="polite">
              <h3 className="mb-3 text-lg font-semibold">{x.ui.estimate}</h3>
              {res && !pending && !res.data ? <p className="text-sm text-[#9c3b2b]">{x.ui.failed}</p>
                : res?.data && !res.data.quote && !pending ? <p className="text-sm text-muted">{x.ui.noPrice}</p>
                : <PriceBox q={res?.data?.quote ?? null} pending={pending} lang={lang} t={t.cfg} />}
            </div>
            <dl className="space-y-2.5 border-t border-line pt-4 text-sm">
              <dt className="sr-only">{x.ui.who}</dt>
              <div><dt className="font-medium">{x.ui.you}</dt><dd className="text-muted">{x.ui.youText}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-medium">{x.ui.we}</dt><dd className="tnum">{count((v) => v !== "manual")}</dd></div>
              <div className="flex justify-between gap-3"><dt className="font-medium">{x.ui.clarify}</dt><dd className="tnum">{count((v) => v === "manual" || v === "check")}</dd></div>
            </dl>
            <a href="#request" className="btn-primary btn-lg btn-arrow w-full !justify-between pl-6">{x.ui.toForm} <span className="ar" aria-hidden><Arrow /></span></a>
          </div>
        </div>
      )}
    </section>
  );
}

function RowCard({ n, r, x, state, steps, full }: { n: number; r: Row; x: ReturnType<typeof ikeaTexts>; state?: { status: RowStatus; why: RowWhy }; steps: { qty: string; dec: string; inc: string }; full: boolean }) {
  const { change, copy, remove } = useIkea.getState();
  const sizes = SIZES[r.series][r.part];
  const drilled = isDrilled(r.part);
  const [other, setOther] = useState(drilled && !isStandard(r));
  const options = sizes ? sizes.h.flatMap((h) => sizes.w.map((w) => ({ value: `${w}x${h}`, label: `${w} × ${h}` }))) : [];
  const setPart = (series: Series, part: FrontPart) => {
    const z = SIZES[series][part];
    const size = !isDrilled(part) ? FREE[part] : isStandard({ series, part, w: r.w, h: r.h }) ? { w: r.w, h: r.h } : { w: z!.w[z!.w.length - 1], h: z!.h[z!.h.length - 1] };
    setOther(false);
    change(r.id, { series, part, side: part === "door" ? r.side ?? "left" : null, ...size });
  };
  return (
    <li className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex items-center gap-2.5 font-medium">
          <span className="tnum grid h-6 min-w-6 place-items-center rounded-full bg-paper px-1.5 text-xs font-semibold">{n}</span>
          {SERIES_NAME[r.series]} · {x.part[r.part]}
        </p>
        <div className="-mr-2 flex text-xs text-muted">
          <button type="button" disabled={full} className="min-h-9 rounded-full px-2.5 transition-colors hover:bg-paper hover:text-ink" onClick={() => copy(r.id)}>{x.ui.copy}</button>
          <button type="button" className="min-h-9 rounded-full px-2.5 transition-colors hover:bg-[#f6e6e1] hover:text-[#9c3b2b]" onClick={() => remove(r.id)}>{x.ui.remove}</button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Cell label={x.ui.series}><Select label={x.ui.series} value={r.series} options={SERIES.map((v) => ({ value: v, label: SERIES_NAME[v] }))} onChange={(v) => setPart(v, partsOf(v).includes(r.part) ? r.part : "door")} /></Cell>
        <Cell label={x.ui.part}><Select label={x.ui.part} value={r.part} options={partsOf(r.series).map((v) => ({ value: v, label: x.part[v] }))} onChange={(v) => setPart(r.series, v)} /></Cell>
        {drilled && (
          <Cell label={x.ui.size}>
            <Select
              label={x.ui.size}
              value={other ? "other" : `${r.w}x${r.h}`}
              options={[...options, { value: "other", label: x.ui.other }]}
              onChange={(v) => {
                if (v === "other") return setOther(true);
                setOther(false);
                const [w, h] = v.split("x").map(Number);
                change(r.id, { w, h });
              }}
            />
          </Cell>
        )}
        {(!drilled || other) && (["w", "h"] as const).map((k) => <Size key={k} id={`${r.id}-${k}`} label={x.ui[k]} value={r[k]} onChange={(v) => change(r.id, { [k]: v })} />)}
        {r.part === "door" && <Cell label={x.ui.side}><Select label={x.ui.side} value={r.side ?? "left"} options={SIDES.map((v) => ({ value: v, label: x.sideShort[v] }))} onChange={(v) => change(r.id, { side: v })} /></Cell>}
        {drilled && <Cell label={x.ui.opening}><Select label={x.ui.opening} value={r.opening} options={OPENINGS.map((v) => ({ value: v, label: x.opening[v] }))} onChange={(v) => change(r.id, { opening: v })} /></Cell>}
        <div className="max-sm:col-span-2">
          <label className="label" htmlFor={`${r.id}-m`}>{x.ui.code}</label>
          <input id={`${r.id}-m`} className="field" maxLength={60} value={r.module} onChange={(e) => change(r.id, { module: e.target.value })} />
        </div>
      </div>
      <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-3">
        <Qty size="sm" min={1} max={99} value={r.qty} labels={steps} onChange={(v) => change(r.id, { qty: v })} />
        {state && (
          <p className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[state.status]}`} aria-hidden />
            {state.why ? x.why[state.why] : x.status[state.status]}
          </p>
        )}
      </div>
    </li>
  );
}

const Cell = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0"><span className="label" aria-hidden>{label}</span>{children}</div>
);

/** A free size: applied when it is a real number, put back to the last one otherwise. */
function Size({ id, label, value, onChange }: { id: string; label: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id} type="number" inputMode="numeric" min={20} max={4000} className="field no-spin tnum" value={text ?? value}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (Number.isInteger(n) && n >= 20 && n <= 4000) onChange(n);
        }}
        onBlur={() => setText(null)}
      />
    </div>
  );
}
