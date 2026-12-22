"use client";
import { useEffect, useState } from "react";
import type { Dict } from "@/i18n/dict";
import { ACCEPT, kb, uploadFile, type Uploaded, type UploadError } from "./studio-files";

export type Attached = Uploaded & { id: string };

const Check = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
);

/** Plans and photos for a request. Files upload as soon as they are chosen; the request refers to them by key. */
export function FileDrop({ s, files, onChange, onBusy, labelledBy }: { s: Dict["studio"]; files: Attached[]; onChange: (fn: (files: Attached[]) => Attached[]) => void; onBusy: (busy: boolean) => void; labelledBy: string }) {
  const [busy, setBusy] = useState<{ id: string; name: string }[]>([]);
  const [drag, setDrag] = useState(false);
  const [fileErr, setFileErr] = useState<{ name: string; why: UploadError }[]>([]);
  const uploading = busy.length > 0;
  useEffect(() => onBusy(uploading), [uploading, onBusy]);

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
        else onChange((fs) => [...fs, { ...r, id: j.id }]);
      }),
    );
  }

  return (
    <>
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
          aria-labelledby={labelledBy}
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
              <button type="button" onClick={() => onChange((fs) => fs.filter((x) => x.id !== f.id))} className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-150 hover:bg-paper hover:text-[#9c3b2b] active:scale-90" aria-label={`${s.removeFile}: ${f.name}`}>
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
    </>
  );
}
