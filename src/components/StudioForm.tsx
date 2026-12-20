"use client";
import { useMe } from "@/components/auth/useMe";
import { useRef, useState } from "react";
import type { Dict } from "@/i18n/dict";
import { ACCEPT, kb, uploadFile, type Uploaded, type UploadError } from "./studio-files";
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
  const [step, setStep] = useState(0);
  const [room, setRoom] = useState("");
  // Files upload as soon as they are chosen; the brief then refers to them by their private keys.
  const [files, setFiles] = useState<(Uploaded & { id: string })[]>([]);
  const [busy, setBusy] = useState<{ id: string; name: string }[]>([]);
  const [drag, setDrag] = useState(false);
  const [fileErr, setFileErr] = useState<{ name: string; why: UploadError }[]>([]);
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

  async function addFiles(list: FileList | null) {
    const chosen = [...(list ?? [])].slice(0, Math.max(0, 10 - files.length - busy.length));
    if (!chosen.length) return;
    setFileErr([]);
    const jobs = chosen.map((f) => ({ id: crypto.randomUUID(), file: f }));
    setBusy((b) => [...b, ...jobs.map((j) => ({ id: j.id, name: j.file.name }))]);
    await Promise.all(
      jobs.map(async (j) => {
        const r = await uploadFile(j.file);
        setBusy((b) => b.filter((x) => x.id !== j.id));
        if (typeof r === "string") setFileErr((e) => [...e, { name: j.file.name, why: r }]);
        else setFiles((fs) => [...fs, { ...r, id: j.id }]);
      }),
    );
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
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "studio", name: f.get("name"), email: f.get("email"), phone: f.get("phone"), room, budget: f.get("budget"), city: f.get("city"), message: f.get("wishes"), files: files.map(({ key, name, size }) => ({ key, name, size })) }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }
  if (state === "sent")
    return (
      <div className="card swap-in flex flex-col items-start gap-5 p-8 sm:p-10" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ok text-white"><Check size={22} /></span>
        <p className="text-lg">{s.sent}</p>
      </div>
    );

  return (
    <form key={me?.id ?? "anon"} onSubmit={submit} className="card p-7 sm:p-9" noValidate>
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
            {s.rooms.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={room === r}
                onClick={() => {
                  setRoom(r);
                  go(1);
                }}
                className={`flex min-h-14 items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97] ${room === r ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}
              >
                {r}
                {room === r && <Check />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="swap-in" data-step="1" hidden={step !== 1} aria-labelledby="s-q1">
          <Q n={1} title={s.qWishes} hint={s.hWishes} />
          <textarea name="wishes" rows={5} className="field" aria-labelledby="s-q1" required />
        </fieldset>

        <fieldset className="swap-in" data-step="2" hidden={step !== 2} aria-labelledby="s-q2">
          <Q n={2} title={s.qBudget} hint={s.hBudget} />
          <input name="budget" className="field text-lg" inputMode="numeric" autoComplete="off" aria-labelledby="s-q2" placeholder="€" />
        </fieldset>

        <fieldset className="swap-in" data-step="3" hidden={step !== 3} aria-labelledby="s-q3">
          <Q n={3} title={s.qCity} />
          <input name="city" className="field text-lg" autoComplete="address-level2" aria-labelledby="s-q3" required />
        </fieldset>

        <fieldset className="swap-in" data-step="4" hidden={step !== 4} aria-labelledby="s-q4">
          <Q n={4} title={s.qFiles} hint={s.hFiles} />
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              void addFiles(e.dataTransfer.files);
            }}
            className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed px-4 py-7 text-center transition-[background-color,border-color] duration-150 ${drag ? "border-ink bg-paper" : "border-ink/25 hover:border-ink/50 hover:bg-paper/60"} ${files.length + busy.length >= 10 ? "pointer-events-none opacity-50" : ""}`}
          >
            <span className={`mb-1 grid h-11 w-11 place-items-center rounded-full bg-paper transition-transform duration-200 ${drag ? "-translate-y-0.5 scale-110" : ""}`} aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" /></svg>
            </span>
            <span className="font-medium">{s.addFiles}</span>
            <span className="text-xs text-muted">{s.fileTypes}</span>
            <input
              type="file"
              multiple
              accept={ACCEPT}
              aria-labelledby="s-q4"
              className="sr-only"
              disabled={files.length + busy.length >= 10}
              onChange={(e) => {
                void addFiles(e.currentTarget.files);
                e.currentTarget.value = "";
              }}
            />
          </label>
          {files.length + busy.length > 0 && (
            <ul className="mt-4 divide-y divide-line rounded-[var(--radius-md)] border border-line text-sm">
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="text-ok"><Check size={14} /></span>
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="tnum shrink-0 text-muted">{kb(f.size)}</span>
                  <button type="button" onClick={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))} className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-150 hover:bg-paper hover:text-[#9c3b2b] active:scale-90" aria-label={`${s.removeFile}: ${f.name}`}>
                    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M5 5l10 10M15 5L5 15" /></svg>
                  </button>
                </li>
              ))}
              {busy.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-4 py-2.5 text-muted">
                  <span className="inline-block size-3 animate-spin rounded-full border-2 border-oak border-t-transparent" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{b.name}</span>
                  <span className="shrink-0">{s.uploading}</span>
                </li>
              ))}
            </ul>
          )}
          {fileErr.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-[#9c3b2b]" role="alert">
              {fileErr.map((e, i) => (
                <li key={i}>{e.name}: {e.why === "type" ? s.fileType : e.why === "too_large" ? s.fileTooLarge : s.fileFailed}</li>
              ))}
            </ul>
          )}
        </fieldset>

        <fieldset className="swap-in" data-step="5" hidden={step !== 5} aria-labelledby="s-q5">
          <Q n={5} title={s.qContact} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="s-name">{t.cfg.name}</label><input id="s-name" name="name" defaultValue={me?.name} className="field" required autoComplete="name" /></div>
            <div><label className="label" htmlFor="s-email">{t.cfg.email}</label><input id="s-email" name="email" defaultValue={me?.email} className="field" required type="email" autoComplete="email" spellCheck={false} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="s-phone">{t.cfg.phone}</label><input id="s-phone" name="phone" defaultValue={me?.phone ?? ""} className="field" type="tel" autoComplete="tel" /></div>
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
          room && <button key="first" type="button" onClick={() => go(1)} className="btn-primary min-w-0 !whitespace-normal text-center">{s.next} <span className="arrow" aria-hidden><Arrow size={14} /></span></button>
        ) : last ? (
          // Its own key: React must not turn the "Next" button into this one in the middle of a click,
          // or that click would send the form.
          <button key="send" type="submit" data-send="1" disabled={state === "sending" || busy.length > 0} className="btn-primary btn-lg min-w-0 !whitespace-normal text-center max-sm:!px-5">{state === "sending" || busy.length > 0 ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={s.uploading} /> : s.submit}</button>
        ) : (
          <button key="next" type="button" onClick={next} className="btn-primary min-w-0 !whitespace-normal py-2 text-center leading-tight max-sm:!px-4">{step === 2 || step === 4 ? s.nextOrSkip : s.next} <span className="arrow shrink-0" aria-hidden><Arrow size={14} /></span></button>
        )}
      </div>
      {state === "error" && <p className="mt-3 text-sm text-[#9c3b2b]" role="alert">{t.ai.error}</p>}
    </form>
  );
}
