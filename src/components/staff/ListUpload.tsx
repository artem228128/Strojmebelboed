"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PriceTexts } from "@/lib/price-texts";

export function ListUpload({ lang, x }: { lang: string; x: PriceTexts }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    const file = body.get("file") as File;
    if (file.size > 4 * 1024 * 1024) return setError(x.tooLarge);
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/price-list", { method: "POST", body }).catch(() => null);
    const d = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    if (d?.id) return router.push(`/${lang}/staff/prices/list?draft=${d.id}`);
    setBusy(false);
    setError({ noColumns: x.noColumns, tooLarge: x.tooLarge, same: x.same }[d?.error ?? ""] ?? x.failed);
  }
  return (
    <form onSubmit={submit} className="rounded-[var(--radius-lg)] bg-white p-5 sm:p-7">
      <h2 className="text-xl font-semibold">{x.upload}</h2>
      <p className="mt-1.5 max-w-2xl text-sm text-muted">{x.uploadHint}</p>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <div><label className="label" htmlFor="pl-f">CSV</label><input id="pl-f" name="file" type="file" required accept=".csv,.txt,text/csv" className="field !py-2.5" /></div>
        <div><label className="label" htmlFor="pl-v">{x.vat}</label><input id="pl-v" name="vat" type="number" min={0} max={50} defaultValue={20} required className="field no-spin" /></div>
        <div><label className="label" htmlFor="pl-c">{x.currency}</label><select id="pl-c" name="currency" className="field"><option>UAH</option><option>EUR</option></select></div>
      </div>
      {error && <p className="mt-4 text-sm text-[#9c3b2b]" role="alert">{error}</p>}
      <button className="btn-primary mt-5" disabled={busy} aria-busy={busy}>{x.readFile}</button>
    </form>
  );
}
