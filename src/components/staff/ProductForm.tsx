"use client";
import { useActionState, useState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { LOCALES } from "@/i18n/dict";
import { saveProduct, type SaveState } from "@/lib/server/catalog-actions";

export interface ProductInit {
  sku: string;
  isNew: boolean;
  names: Partial<Record<Locale, string>>;
  autoNames: Partial<Record<Locale, string>>;
  price: number | "";
  inStock: boolean;
  hidden: boolean;
  brand: string;
  unit: string;
  images: string[];
  specs: string;
  section: string;
  sub: string;
}

const LANG_NAME: Record<Locale, string> = { nl: "Nederlands", en: "English", es: "Español", ru: "Русский" };

function Photos({ initial, a }: { initial: string[]; a: Dict["adm"] }) {
  const [list, setList] = useState(initial);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  async function upload(files: FileList | null) {
    setErr(false);
    for (const file of [...(files ?? [])].slice(0, 10)) {
      setBusy(true);
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/catalog-upload", { method: "POST", body }).catch(() => null);
      setBusy(false);
      if (!res?.ok) {
        setErr(true);
        continue;
      }
      const { url } = (await res.json()) as { url: string };
      setList((l) => [...l, url]);
    }
  }
  return (
    <div>
      <input type="hidden" name="images" value={JSON.stringify(list)} />
      <ul className="flex flex-wrap gap-3">
        {list.map((src, i) => (
          <li key={src} className="w-28">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="size-28 rounded-[var(--radius-sm)] border border-line bg-white object-contain" />
            <div className="mt-1 flex justify-between text-xs">
              {i > 0 ? <button type="button" className="text-muted hover:text-ink" onClick={() => setList((l) => [src, ...l.filter((x) => x !== src)])}>{a.first}</button> : <span />}
              <button type="button" className="text-muted hover:text-ink" onClick={() => setList((l) => l.filter((x) => x !== src))}>{a.remove}</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="btn-ghost cursor-pointer">
          {busy ? "…" : a.upload}
          <input type="file" accept=".jpg,.jpeg,.png,.webp" multiple className="sr-only" onChange={(e) => { void upload(e.currentTarget.files); e.currentTarget.value = ""; }} />
        </label>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={a.url} aria-label={a.url} className="field min-w-[220px] flex-1" type="url" />
        <button type="button" className="btn-ghost" disabled={!/^https:\/\/\S+$/.test(url)} onClick={() => { setList((l) => (l.includes(url) ? l : [...l, url])); setUrl(""); }}>{a.addUrl}</button>
      </div>
      {err && <p className="mt-2 text-sm text-[#9c3b2b]" role="alert">{a.uploadFailed}</p>}
    </div>
  );
}

export function ProductForm({ lang, a, init, sections, supplierPrice, saved }: {
  lang: Locale;
  a: Dict["adm"];
  init: ProductInit;
  sections: { id: string; name: string; subs: { id: string; name: string }[] }[];
  supplierPrice?: string;
  saved?: boolean;
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveProduct, null);
  const [section, setSection] = useState(init.section);
  const subs = sections.find((s) => s.id === section)?.subs ?? [];
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="sku" value={init.sku} />
      <input type="hidden" name="isNew" value={init.isNew ? "1" : "0"} />

      <section className="rounded-[var(--radius-lg)] bg-white p-6">
        <h2 className="text-xs uppercase tracking-wide text-muted">{a.name}</h2>
        <p className="mt-1 text-sm text-muted">{init.isNew ? null : a.nameHint}</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {LOCALES.map((l) => (
            <div key={l}>
              <label className="label" htmlFor={`n-${l}`}>{LANG_NAME[l]}</label>
              <input id={`n-${l}`} name={`name_${l}`} defaultValue={init.names[l] ?? ""} placeholder={init.autoNames[l] ?? ""} className="field" maxLength={300} />
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-[var(--radius-lg)] bg-white p-6 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="p-price">{a.price}</label>
          <input id="p-price" name="price" defaultValue={init.price} inputMode="decimal" className="field tnum" required={init.isNew} />
          {supplierPrice && <p className="mt-1 text-xs text-muted">{a.supplierPrice.replace("{p}", supplierPrice)}</p>}
        </div>
        <div className="flex flex-col justify-end gap-3 pb-1">
          <label className="flex items-center gap-2"><input type="checkbox" name="inStock" defaultChecked={init.inStock} className="size-4 accent-[var(--ink)]" /> {a.inStock}</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="hidden" defaultChecked={init.hidden} className="size-4 accent-[var(--ink)]" /> {a.hide}</label>
        </div>
        <div>
          <label className="label" htmlFor="p-brand">{a.brand}</label>
          <input id="p-brand" name="brand" defaultValue={init.brand} className="field" maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="p-unit">{a.unit}</label>
          <input id="p-unit" name="unit" defaultValue={init.unit} className="field" maxLength={30} />
        </div>
        {init.isNew && (
          <>
            <div>
              <label className="label" htmlFor="p-section">{a.section}</label>
              <select id="p-section" name="section" value={section} onChange={(e) => setSection(e.target.value)} className="field" required>
                <option value="">{a.none}</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="p-sub">{a.sub}</label>
              <select id="p-sub" name="sub" defaultValue={init.sub} key={section} className="field">
                <option value="">{a.none}</option>
                {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </>
        )}
      </section>

      <section className="rounded-[var(--radius-lg)] bg-white p-6">
        <h2 className="mb-4 text-xs uppercase tracking-wide text-muted">{a.photos}</h2>
        <Photos initial={init.images} a={a} />
      </section>

      <section className="rounded-[var(--radius-lg)] bg-white p-6">
        <label className="text-xs uppercase tracking-wide text-muted" htmlFor="p-specs">{a.specs}</label>
        <p className="mt-1 text-sm text-muted">{a.specsHint}</p>
        <textarea id="p-specs" name="specs" defaultValue={init.specs} rows={Math.min(16, Math.max(5, init.specs.split("\n").length + 1))} className="field mt-3 font-mono text-sm" />
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button className="btn-primary btn-lg" disabled={pending}>{pending ? "…" : a.save}</button>
        {state?.error && <p className="text-sm text-[#9c3b2b]" role="alert">{a.required}</p>}
        {saved && !state && <p className="text-sm text-muted" role="status">{a.saved}</p>}
      </div>
    </form>
  );
}
