"use client";
import { useState } from "react";
import type { Config } from "@/lib/configurator/types";
import type { QuoteTexts } from "@/lib/quote-texts";

/** Copies a link that opens this design as it is now. */
export function ShareLink({ config, t, lang }: { config: Config; t: QuoteTexts; lang: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "fail">("idle");
  const show = (s: "done" | "fail") => {
    setState(s);
    setTimeout(() => setState("idle"), 2200);
  };
  async function share() {
    setState("busy");
    try {
      const res = await fetch("/api/shares", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ config }) });
      if (!res.ok) return show("fail");
      const { token } = (await res.json()) as { token: string };
      const url = `${location.origin}/${lang}/configurator?d=${token}`;
      // Some browsers refuse the clipboard after a wait: then the link is shown to copy by hand.
      await navigator.clipboard.writeText(url).catch(() => void window.prompt(t.linkManual, url));
      show("done");
    } catch {
      show("fail");
    }
  }
  return (
    <button type="button" onClick={share} disabled={state === "busy"} aria-live="polite" className="btn-ghost shrink-0 !px-4">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" /></svg>
      <span className={state === "done" ? "text-ok" : state === "fail" ? "text-[#9c3b2b]" : ""}>{state === "done" ? t.copied : state === "fail" ? t.linkFail : t.link}</span>
    </button>
  );
}
