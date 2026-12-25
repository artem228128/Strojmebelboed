"use client";
import { useEffect, useState } from "react";
import type { Config, Quote, Service } from "./types";

/**
 * The price of a design, worked out by the server (costs and the markup never reach the browser).
 * The last price stays on screen, marked as pending, while a change is being priced.
 */
export function useEstimate(config: Config, locale: string, ready: boolean, initial?: Quote, service?: Service) {
  const body = JSON.stringify({ config, locale, service });
  const [state, setState] = useState<{ body: string | null; q: Quote | null; failed: boolean }>({ body: null, q: initial ?? null, failed: false });
  useEffect(() => {
    if (!ready) return;
    const ctl = new AbortController();
    // Wait for a pause: a dragged slider changes the design many times a second.
    const id = setTimeout(async () => {
      try {
        const res = await fetch("/api/estimates", { method: "POST", headers: { "content-type": "application/json" }, body, signal: ctl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const q = (await res.json()) as Quote;
        if (!ctl.signal.aborted) setState({ body, q, failed: false });
      } catch {
        // A price for another design must not stay on screen as if it were this one's.
        if (!ctl.signal.aborted) setState({ body, q: null, failed: true });
      }
    }, 180);
    return () => {
      clearTimeout(id);
      ctl.abort();
    };
  }, [body, ready]);
  return { q: state.q, pending: state.body !== body, failed: state.failed && state.body === body };
}
