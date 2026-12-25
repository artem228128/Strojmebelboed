"use client";
import { useRef, useState } from "react";
import { useMe } from "@/components/auth/useMe";
import { FileDrop, type Attached } from "@/components/FileDrop";
import type { Dict } from "@/i18n/dict";
import type { FormUi } from "@/lib/pages";
import { sendLead } from "@/lib/send-lead";
import { useIkea, useIkeaReady } from "@/lib/ikea/store";
import type { IkeaTexts } from "@/lib/ikea/texts";
import type { Topic } from "@/lib/topics";
import { useDraft } from "@/lib/useDraft";

type Props = {
  topic: Topic;
  /** Heading of the form and the question above the choices. */
  title: string;
  choose: string;
  messagePh: string;
  choices: { id: string; label: string }[];
  /** Chosen from the start, on a page about one kind of furniture. */
  initial?: string;
  ui: FormUi;
  studio: Dict["studio"];
  labels: { name: string; email: string; error: string };
  /** On the IKEA page: the list of fronts put together above travels with the request. */
  ikea?: IkeaTexts["ui"];
};

/** One request form for the furniture, IKEA, services and business pages. */
export function RequestForm({ topic, title, choose, messagePh, choices, initial, ui, studio, labels, ikea }: Props) {
  const list = useIkea();
  const rows = useIkeaReady() && ikea ? list.rows : [];
  const me = useMe().user;
  const [v, patch, clearDraft] = useDraft(`${topic}:${initial ?? ""}`, {
    choices: (initial ? [initial] : []) as string[], message: "", postcode: "", budget: "", company: "", files: [] as Attached[],
    name: null as string | null, email: null as string | null, phone: null as string | null,
  });
  // The series on the list are chosen by it; they can't be out of step.
  const fromList: string[] = [...new Set(rows.map((r) => r.series))];
  const chosen = [...new Set([...v.choices, ...fromList])];
  const postcode = v.postcode || (rows.length ? list.postcode : "");
  const contact = { name: v.name ?? me?.name ?? "", email: v.email ?? me?.email ?? "", phone: v.phone ?? me?.phone ?? "" };
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [ref, setRef] = useState("");
  const [uploading, setUploading] = useState(false);
  const [noChoice, setNoChoice] = useState(false);
  const group = useRef<HTMLDivElement>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!chosen.length) {
      setNoChoice(true);
      group.current?.querySelector("button")?.focus();
      return;
    }
    if (!e.currentTarget.reportValidity() || state === "sending") return;
    setState("sending");
    const sent = await sendLead({
      kind: "studio", topic, ...contact, choices: chosen, message: v.message, postcode,
      budget: v.budget || null, company: v.company || null, files: v.files.map(({ key, name, size }) => ({ key, name, size })),
      ...(rows.length ? { ikea: { decor: list.decor, rows, assembly: list.assembly } } : {}),
    });
    if (sent) {
      clearDraft();
      if (rows.length) list.clear();
      setRef(sent.ref);
    }
    setState(sent ? "sent" : "error");
  }

  if (state === "sent")
    return (
      <div className="card swap-in p-7 sm:p-9" role="status">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-ok text-white" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l4 4 8-9" /></svg>
        </span>
        <h2 className="display mt-5 text-3xl">{ui.sentTitle}</h2>
        <p className="mt-2 text-muted">{ui.sentText}</p>
        <p className="tnum mt-4 text-sm">{ui.ref}: <b className="font-semibold">{ref}</b></p>
        <button
          type="button"
          className="btn-ghost mt-6"
          onClick={() => {
            patch({ choices: initial ? [initial] : [], message: "", budget: "", files: [] });
            setState("idle");
          }}
        >
          {ui.another}
        </button>
      </div>
    );

  const field = (key: "postcode" | "budget" | "company", props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <div>
      <label className="label" htmlFor={`r-${key}`}>{ui[key]}</label>
      <input id={`r-${key}`} value={key === "postcode" ? postcode : v[key]} onChange={(e) => {
        patch({ [key]: e.target.value });
        if (key === "postcode" && rows.length) list.put({ postcode: e.target.value });
      }} className="field" aria-describedby={hint ? `r-${key}-h` : undefined} {...props} />
      {hint && <p id={`r-${key}-h`} className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="card p-6 sm:p-9" noValidate aria-labelledby="r-title">
      <h2 id="r-title" className="display text-3xl">{title}</h2>
      <div ref={group} role="group" aria-labelledby="r-choose" aria-describedby={noChoice ? "r-choose-e" : undefined} className="mt-6">
        <p id="r-choose" className="label">{choose}</p>
        <div className="flex flex-wrap gap-2">
          {choices.map((c) => {
            const on = chosen.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                className="chip press"
                onClick={() => {
                  setNoChoice(false);
                  patch((cur) => ({ choices: cur.choices.includes(c.id) ? cur.choices.filter((x) => x !== c.id) : [...cur.choices, c.id] }));
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        {noChoice && <p id="r-choose-e" className="mt-2 text-sm text-[#9c3b2b]" role="alert">{ui.chooseErr}</p>}
      </div>

      {ikea && rows.length > 0 && (
        <p className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-paper px-4 py-3 text-sm">
          <span className="tnum font-medium">{ikea.attached.replace("{n}", String(rows.reduce((a, r) => a + r.qty, 0)))}</span>
          <a href="#fronts" className="underline underline-offset-4">{ikea.edit}</a>
        </p>
      )}

      <div className="mt-6">
        <label className="label" htmlFor="r-message">{ui.message}</label>
        <textarea id="r-message" rows={4} maxLength={5000} value={v.message} onChange={(e) => patch({ message: e.target.value })} placeholder={messagePh} className="field" required={topic === "services"} />
      </div>

      <div className="mt-5">
        <p id="r-files" className="label">{ui.files}</p>
        <FileDrop s={studio} files={v.files} onChange={(fn) => patch((c) => ({ files: fn(c.files) }))} onBusy={setUploading} labelledBy="r-files" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
        {topic === "business" && field("company", { autoComplete: "organization", maxLength: 200 })}
        {field("postcode", { autoComplete: "postal-code", maxLength: 12, required: topic !== "business" }, topic === "business" ? undefined : ui.postcodeHint)}
        {topic === "furniture" && field("budget", { inputMode: "numeric", autoComplete: "off", maxLength: 50 })}
        <div className={topic === "furniture" || topic === "business" ? "" : "sm:row-start-2"}><label className="label" htmlFor="r-name">{labels.name}</label><input id="r-name" value={contact.name} onChange={(e) => patch({ name: e.target.value })} className="field" required maxLength={200} autoComplete="name" /></div>
        <div className={topic === "furniture" || topic === "business" ? "" : "sm:row-start-2"}><label className="label" htmlFor="r-email">{labels.email}</label><input id="r-email" type="email" value={contact.email} onChange={(e) => patch({ email: e.target.value })} className="field" required maxLength={200} autoComplete="email" spellCheck={false} /></div>
        <div><label className="label" htmlFor="r-phone">{ui.phone}</label><input id="r-phone" type="tel" value={contact.phone} onChange={(e) => patch({ phone: e.target.value })} className="field" maxLength={50} autoComplete="tel" /></div>
      </div>

      <button type="submit" disabled={state === "sending" || uploading} className="btn-primary btn-lg mt-7 w-full" aria-busy={state === "sending" || uploading}>
        {state === "sending" || uploading ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-label={studio.uploading} /> : ui.send}
      </button>
      {state === "error" && <p className="mt-3 text-sm text-[#9c3b2b]" role="alert">{labels.error}</p>}
    </form>
  );
}
