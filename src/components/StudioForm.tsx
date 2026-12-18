"use client";
import { useMe } from "@/components/auth/useMe";
import { useRef, useState } from "react";
import type { Dict } from "@/i18n/dict";

/** One question's heading; it takes focus when its step opens. */
function Q({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="mb-5">
      <h3 tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-3xl" id={`s-q${n}`}>{title}</h3>
      {hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

/**
 * The design-studio brief, asked one question at a time. All fields live in one form (hidden steps keep
 * their values and the chosen files), so the request sends everything together at the end.
 */
export function StudioForm({ t }: { t: Dict }) {
  const me = useMe().user;
  const s = t.studio;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [step, setStep] = useState(0);
  const [room, setRoom] = useState("");
  const stepsRef = useRef<HTMLDivElement>(null);
  const STEPS = 6;
  const last = step === STEPS - 1;

  /** Checks the fields of the current step; the browser shows what is missing. */
  function stepValid() {
    const box = stepsRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`);
    for (const el of box?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea") ?? []) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    return true;
  }
  function go(to: number) {
    setStep(to);
    // Move focus to the new question so keyboard and screen-reader users land on it.
    requestAnimationFrame(() => stepsRef.current?.querySelector<HTMLElement>(`[data-step="${to}"] h3`)?.focus());
  }
  function next() {
    if (stepValid()) go(Math.min(step + 1, STEPS - 1));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Only the send button sends. Enter in a field moves on (or does nothing on the last step), so the
    // person always sees their contact details before the request goes out.
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    if (!last) return next();
    if (submitter?.getAttribute("data-send") !== "1") return;
    if (!stepValid()) return;
    setState("sending");
    try {
      const f = new FormData(e.currentTarget);
      // Demo: only file names are recorded; file storage (S3) comes with the client account phase.
      const files = (f.getAll("files") as File[]).filter((x) => x.size).map((x) => x.name);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "studio", name: f.get("name"), email: f.get("email"), phone: f.get("phone"), room, budget: f.get("budget"), city: f.get("city"), message: f.get("wishes"), files }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }
  if (state === "sent") return <div className="card p-8 text-lg" role="status">{s.sent}</div>;

  return (
    <form key={me?.id ?? "anon"} onSubmit={submit} className="card p-7 sm:p-9" noValidate>
      <div className="mb-6 flex items-center gap-4">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-oak transition-[width] duration-300" style={{ width: `${((step + 1) / STEPS) * 100}%` }} />
        </div>
        <span className="tnum shrink-0 text-sm text-muted" aria-live="polite">{s.stepOf.replace("{n}", String(step + 1)).replace("{m}", String(STEPS))}</span>
      </div>

      <div ref={stepsRef}>
        <fieldset data-step="0" hidden={step !== 0} aria-labelledby="s-q0">
          <Q n={0} title={s.qRoom} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {s.rooms.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={room === r}
                onClick={() => {
                  setRoom(r);
                  go(1);
                }}
                className={`rounded-[var(--radius-sm)] border px-4 py-4 text-left font-medium transition-colors ${room === r ? "border-oak bg-cream" : "border-line hover:border-ink/40"}`}
              >
                {r}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset data-step="1" hidden={step !== 1} aria-labelledby="s-q1">
          <Q n={1} title={s.qWishes} hint={s.hWishes} />
          <textarea name="wishes" rows={5} className="field" aria-labelledby="s-q1" required />
        </fieldset>

        <fieldset data-step="2" hidden={step !== 2} aria-labelledby="s-q2">
          <Q n={2} title={s.qBudget} hint={s.hBudget} />
          <input name="budget" className="field text-lg" inputMode="numeric" autoComplete="off" aria-labelledby="s-q2" placeholder="€" />
        </fieldset>

        <fieldset data-step="3" hidden={step !== 3} aria-labelledby="s-q3">
          <Q n={3} title={s.qCity} />
          <input name="city" className="field text-lg" autoComplete="address-level2" aria-labelledby="s-q3" required />
        </fieldset>

        <fieldset data-step="4" hidden={step !== 4} aria-labelledby="s-q4">
          <Q n={4} title={s.qFiles} hint={s.hFiles} />
          <input type="file" name="files" multiple accept="image/*,.pdf,.dwg,.dxf" aria-labelledby="s-q4" className="field file:mr-3 file:rounded-[var(--radius-sm)] file:border-0 file:bg-cream file:px-3 file:py-1.5 file:text-sm" />
        </fieldset>

        <fieldset data-step="5" hidden={step !== 5} aria-labelledby="s-q5">
          <Q n={5} title={s.qContact} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="s-name">{t.cfg.name}</label><input id="s-name" name="name" defaultValue={me?.name} className="field" required autoComplete="name" /></div>
            <div><label className="label" htmlFor="s-email">{t.cfg.email}</label><input id="s-email" name="email" defaultValue={me?.email} className="field" required type="email" autoComplete="email" spellCheck={false} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="s-phone">{t.cfg.phone}</label><input id="s-phone" name="phone" defaultValue={me?.phone ?? ""} className="field" type="tel" autoComplete="tel" /></div>
          </div>
        </fieldset>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => go(step - 1)} className="btn-ghost">← {s.back}</button>
        ) : (
          <span />
        )}
        {step === 0 ? (
          room && <button key="first" type="button" onClick={() => go(1)} className="btn-primary">{s.next} →</button>
        ) : last ? (
          // Its own key: React must not turn the "Next" button into this one in the middle of a click,
          // or that click would send the form.
          <button key="send" type="submit" data-send="1" disabled={state === "sending"} className="btn-primary btn-lg">{state === "sending" ? "…" : s.submit}</button>
        ) : (
          <button key="next" type="button" onClick={next} className="btn-primary">{step === 2 || step === 4 ? s.nextOrSkip : s.next} →</button>
        )}
      </div>
      {state === "error" && <p className="mt-3 text-sm text-[#9c3b2b]" role="alert">{t.ai.error}</p>}
    </form>
  );
}
