"use client";
import { useMe } from "@/components/auth/useMe";
import { useState } from "react";
import type { Dict } from "@/i18n/dict";

export function StudioForm({ t }: { t: Dict }) {
  const me = useMe().user;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    try {
      const f = new FormData(e.currentTarget);
      // Demo: only file names are recorded; file storage (S3) comes with the client account phase.
      const files = (f.getAll("files") as File[]).filter((x) => x.size).map((x) => x.name);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "studio", name: f.get("name"), email: f.get("email"), phone: f.get("phone"), room: f.get("room"), budget: f.get("budget"), city: f.get("city"), message: f.get("wishes"), files }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }
  if (state === "sent") return <div className="card p-8 text-lg" role="status">{t.studio.sent}</div>;
  return (
    <form key={me?.id ?? "anon"} onSubmit={submit} className="card grid gap-5 p-7 sm:grid-cols-2 sm:p-9">
      <div><label className="label" htmlFor="s-name">{t.cfg.name}</label><input id="s-name" name="name" defaultValue={me?.name} className="field" required autoComplete="name" /></div>
      <div><label className="label" htmlFor="s-email">{t.cfg.email}</label><input id="s-email" name="email" defaultValue={me?.email} className="field" required type="email" autoComplete="email" spellCheck={false} /></div>
      <div><label className="label" htmlFor="s-phone">{t.cfg.phone}</label><input id="s-phone" name="phone" defaultValue={me?.phone ?? ""} className="field" type="tel" autoComplete="tel" /></div>
      <div><label className="label" htmlFor="s-city">{t.studio.city}</label><input id="s-city" name="city" className="field" autoComplete="address-level2" /></div>
      <div>
        <label className="label" htmlFor="s-room">{t.studio.room}</label>
        <select id="s-room" name="room" className="field">{t.studio.rooms.map((r) => <option key={r}>{r}</option>)}</select>
      </div>
      <div><label className="label" htmlFor="s-budget">{t.studio.budget}</label><input id="s-budget" name="budget" className="field" inputMode="numeric" autoComplete="off" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="s-wishes">{t.studio.wishes}</label><textarea id="s-wishes" name="wishes" rows={4} className="field" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="s-files">{t.studio.files}</label><input id="s-files" type="file" name="files" multiple accept="image/*,.pdf,.dwg,.dxf" className="field file:mr-3 file:rounded-[var(--radius-sm)] file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-sm" /></div>
      <button disabled={state === "sending"} className="btn-primary btn-lg sm:col-span-2">{state === "sending" ? "…" : t.studio.submit}</button>
      {state === "error" && <p className="text-sm text-[#9c3b2b] sm:col-span-2" role="alert">{t.ai.error}</p>}
    </form>
  );
}
