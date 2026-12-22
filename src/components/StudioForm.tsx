"use client";
import { useMe } from "@/components/auth/useMe";
import { useRef, useState } from "react";
import type { Dict } from "@/i18n/dict";
import { sendLead } from "@/lib/send-lead";
import { useDraft } from "@/lib/useDraft";
import { FileDrop, type Attached } from "./FileDrop";
import { Arrow } from "./Arrow";

const Check = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
);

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
  const [ref, setRef] = useState("");
  const [v, patch, clearDraft] = useDraft("studio", { room: -1, wishes: "", budget: "", city: "", files: [] as Attached[], name: null as string | null, email: null as string | null, phone: null as string | null });
  const [uploading, setUploading] = useState(false);
  // The account's details fill the contact fields until the person types their own.
  const contact = { name: v.name ?? me?.name ?? "", email: v.email ?? me?.email ?? "", phone: v.phone ?? me?.phone ?? "" };
  const [step, setStep] = useState(0);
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
    const sent = await sendLead({ kind: "studio", ...contact, room: s.rooms[v.room], budget: v.budget, city: v.city, message: v.wishes, files: v.files.map(({ key, name, size }) => ({ key, name, size })) });
    if (sent) {
      clearDraft();
      setRef(sent.ref);
    }
    setState(sent ? "sent" : "error");
  }
  if (state === "sent")
    return (
      <div className="card swap-in flex flex-col items-start gap-5 p-8 sm:p-10" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ok text-white"><Check size={22} /></span>
        <div><p className="text-lg">{s.sent}</p><p className="tnum mt-1 text-sm text-muted">№ {ref}</p></div>
      </div>
    );

  return (
    <form onSubmit={submit} className="card p-7 sm:p-9" noValidate>
      <div className="mb-6 flex items-center gap-4">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-ink transition-[width] duration-500 ease-[cubic-bezier(.2,.7,.2,1)]" style={{ width: `${((step + 1) / STEPS) * 100}%` }} />
        </div>
        <span className="tnum shrink-0 text-sm text-muted" aria-live="polite">{s.stepOf.replace("{n}", String(step + 1)).replace("{m}", String(STEPS))}</span>
      </div>

      <div ref={stepsRef}>
        <fieldset className="swap-in" data-step="0" hidden={step !== 0} aria-labelledby="s-q0">
          <Q n={0} title={s.qRoom} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {s.rooms.map((r, i) => (
              <button
                key={r}
                type="button"
                aria-pressed={v.room === i}
                onClick={() => {
                  patch({ room: i });
                  go(1);
                }}
                className={`flex min-h-14 items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97] ${v.room === i ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
              >
                {r}
                {v.room === i && <Check />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="swap-in" data-step="1" hidden={step !== 1} aria-labelledby="s-q1">
          <Q n={1} title={s.qWishes} hint={s.hWishes} />
          <textarea name="wishes" value={v.wishes} onChange={(e) => patch({ wishes: e.target.value })} rows={5} className="field" aria-labelledby="s-q1" required />
        </fieldset>

        <fieldset className="swap-in" data-step="2" hidden={step !== 2} aria-labelledby="s-q2">
          <Q n={2} title={s.qBudget} hint={s.hBudget} />
          <input name="budget" value={v.budget} onChange={(e) => patch({ budget: e.target.value })} className="field text-lg" inputMode="numeric" autoComplete="off" aria-labelledby="s-q2" placeholder="€" />
        </fieldset>

        <fieldset className="swap-in" data-step="3" hidden={step !== 3} aria-labelledby="s-q3">
          <Q n={3} title={s.qCity} />
          <input name="city" value={v.city} onChange={(e) => patch({ city: e.target.value })} className="field text-lg" autoComplete="address-level2" aria-labelledby="s-q3" required />
        </fieldset>

        <fieldset className="swap-in" data-step="4" hidden={step !== 4} aria-labelledby="s-q4">
          <Q n={4} title={s.qFiles} hint={s.hFiles} />
          <FileDrop s={s} files={v.files} onChange={(fn) => patch((c) => ({ files: fn(c.files) }))} onBusy={setUploading} labelledBy="s-q4" />
        </fieldset>

        <fieldset className="swap-in" data-step="5" hidden={step !== 5} aria-labelledby="s-q5">
          <Q n={5} title={s.qContact} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="s-name">{t.cfg.name}</label><input id="s-name" name="name" value={contact.name} onChange={(e) => patch({ name: e.target.value })} className="field" required autoComplete="name" /></div>
            <div><label className="label" htmlFor="s-email">{t.cfg.email}</label><input id="s-email" name="email" value={contact.email} onChange={(e) => patch({ email: e.target.value })} className="field" required type="email" autoComplete="email" spellCheck={false} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="s-phone">{t.cfg.phone}</label><input id="s-phone" name="phone" value={contact.phone} onChange={(e) => patch({ phone: e.target.value })} className="field" type="tel" autoComplete="tel" /></div>
          </div>
        </fieldset>
      </div>

      <div className="mt-7 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => go(step - 1)} className="btn-ghost shrink-0 max-sm:!px-4"><span className="rotate-180" aria-hidden><Arrow size={14} /></span>{s.back}</button>
        ) : (
          <span />
        )}
        {step === 0 ? (
          v.room >= 0 && <button key="first" type="button" onClick={() => go(1)} className="btn-primary min-w-0 !whitespace-normal text-center">{s.next} <span className="arrow" aria-hidden><Arrow size={14} /></span></button>
        ) : last ? (
          // Its own key: React must not turn the "Next" button into this one in the middle of a click,
          // or that click would send the form.
          <button key="send" type="submit" data-send="1" disabled={state === "sending" || uploading} className="btn-primary btn-lg min-w-0 !whitespace-normal text-center max-sm:!px-5">{state === "sending" || uploading ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={s.uploading} /> : s.submit}</button>
        ) : (
          <button key="next" type="button" onClick={next} className="btn-primary min-w-0 !whitespace-normal py-2 text-center leading-tight max-sm:!px-4">{step === 2 || step === 4 ? s.nextOrSkip : s.next} <span className="arrow shrink-0" aria-hidden><Arrow size={14} /></span></button>
        )}
      </div>
      {state === "error" && <p className="mt-3 text-sm text-[#9c3b2b]" role="alert">{t.ai.error}</p>}
    </form>
  );
}
