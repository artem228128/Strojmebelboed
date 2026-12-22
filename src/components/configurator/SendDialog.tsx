"use client";
import { useState } from "react";
import type { Dict } from "@/i18n/dict";
import { sendLead } from "@/lib/send-lead";
import { useMe } from "@/components/auth/useMe";

export function SendDialog({ t, onClose, payload, hasErrors, projectId }: { t: Dict["cfg"]; onClose: () => void; payload: unknown; hasErrors: boolean; projectId?: string | null }) {
  const me = useMe().user;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [ref, setRef] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const f = new FormData(e.currentTarget);
    const sent = await sendLead({ kind: "configurator", name: f.get("name"), email: f.get("email"), phone: f.get("phone"), message: f.get("message"), project: payload, projectId });
    if (sent) setRef(sent.ref);
    setState(sent ? "sent" : "error");
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-ink/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="card w-full max-w-md overscroll-contain p-7" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 display text-3xl">{t.sendTitle}</h3>
        {state === "sent" ? (
          <div className="text-sm" role="status"><p>{t.sent}</p><p className="tnum mt-1 text-muted">№ {ref}</p></div>
        ) : (
          <form key={me?.id ?? "anon"} onSubmit={submit} className="space-y-3">
            {hasErrors && <p className="rounded-[var(--radius-sm)] bg-[#f5ebdc] p-2 text-xs text-[#7d4a17]">{t.checks}: ✕</p>}
            <input required name="name" placeholder={t.name} defaultValue={me?.name} autoComplete="name" className="field" />
            <input required type="email" name="email" placeholder={t.email} defaultValue={me?.email} autoComplete="email" className="field" />
            <input name="phone" placeholder={t.phone} defaultValue={me?.phone ?? ""} autoComplete="tel" className="field" />
            <textarea name="message" placeholder={t.message} rows={3} className="field" />
            <button disabled={state === "sending"} className="btn-primary w-full">{state === "sending" ? "…" : t.submit}</button>
            {state === "error" && <p className="text-xs text-[#9c3b2b]">Error</p>}
          </form>
        )}
      </div>
    </div>
  );
}
