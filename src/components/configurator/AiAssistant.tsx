"use client";
import { useRef, useState } from "react";
import { useConfigurator } from "@/lib/configurator/store";
import type { Dict, Locale } from "@/i18n/dict";

type Mode = "describe" | "photo" | "chat";
interface Msg {
  role: "user" | "assistant";
  content: string;
}

async function fileToJpeg(file: File, max = 1568): Promise<{ data: string; mediaType: "image/jpeg"; preview: string }> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL("image/jpeg", 0.85);
  return { data: url.split(",")[1], mediaType: "image/jpeg", preview: url };
}

export function AiAssistant({ lang, t }: { lang: Locale; t: Dict["ai"] }) {
  const [mode, setMode] = useState<Mode>("describe");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [image, setImage] = useState<Awaited<ReturnType<typeof fileToJpeg>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: "ok" | "offline" | "error"; text: string } | null>(null);
  const [chat, setChat] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  async function generate() {
    setBusy(true);
    setResult(null);
    try {
      const body = mode === "photo" ? { text: note, image: image ? { data: image.data, mediaType: image.mediaType } : undefined } : { text };
      const res = await fetch("/api/ai/configure", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, locale: lang, current: useConfigurator.getState().config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      useConfigurator.getState().set(data.config);
      setResult(data.source === "offline" ? { kind: "offline", text: t.offline } : { kind: "ok", text: data.explanation || t.applied });
    } catch (e) {
      setResult({ kind: e instanceof Error && e.message === "offline" ? "offline" : "error", text: e instanceof Error && e.message === "offline" ? t.offline : t.error });
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    const q = input.trim();
    if (!q || busy) return;
    const next: Msg[] = [...chat, { role: "user", content: q }];
    setChat([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, locale: lang, current: useConfigurator.getState().config }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setChat([...next, { role: "assistant", content: acc }]);
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      }
    } catch (e) {
      setChat([...next, { role: "assistant", content: e instanceof Error && e.message === "offline" ? t.offline : t.error }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="flex items-center gap-2 display text-2xl">
          <span className="inline-block h-2 w-2 rounded-full bg-oak" /> {t.title}
        </h2>
        <div className="flex w-full rounded-full bg-cream p-1 text-[13px] sm:w-auto sm:text-sm">
          {(["describe", "photo", "chat"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`min-h-10 min-w-0 flex-1 whitespace-nowrap rounded-full px-2 transition-colors sm:px-3 ${mode === m ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
              {t[m]}
            </button>
          ))}
        </div>
      </div>
      <div className="p-5">
        {mode === "describe" && (
          <div className="space-y-3">
            <textarea className="field min-h-28" placeholder={t.describePh} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary" disabled={busy || !text.trim()} onClick={generate}>{busy ? t.thinking : t.generate}</button>
          </div>
        )}
        {mode === "photo" && (
          <div className="space-y-3">
            <p className="text-sm text-muted">{t.photoHint}</p>
            <label className="flex cursor-pointer items-center justify-center rounded-[var(--radius-sm)] border-2 border-dashed border-line p-4 hover:border-oak">
              {image ? <img src={image.preview} alt="" className="max-h-48 rounded" /> : <span className="text-sm text-muted">JPG / PNG / WEBP</span>}
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => e.target.files?.[0] && setImage(await fileToJpeg(e.target.files[0]))} />
            </label>
            <input className="field" placeholder={t.photoNote} value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="btn-primary" disabled={busy || !image} onClick={generate}>{busy ? t.thinking : t.generate}</button>
          </div>
        )}
        {mode === "chat" && (
          <div>
            <div ref={listRef} className="mb-3 max-h-72 space-y-2 overflow-y-auto text-sm">
              <div className="max-w-[85%] rounded-[var(--radius-md)] bg-cream px-3 py-2">{t.chatWelcome}</div>
              {chat.map((m, i) => (
                <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-[var(--radius-md)] px-3 py-2 ${m.role === "user" ? "ml-auto bg-ink text-paper" : "bg-cream"}`}>
                  {m.content || "…"}
                </div>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
              <input className="field" placeholder={t.chatPh} value={input} onChange={(e) => setInput(e.target.value)} />
              <button className="btn-primary" disabled={busy}>{t.sendMsg}</button>
            </form>
          </div>
        )}
        {result && mode !== "chat" && (
          <p className={`mt-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm ${result.kind === "ok" ? "bg-[#eef2ea] text-[#3f5a39]" : result.kind === "offline" ? "bg-[#f5ebdc] text-[#7d4a17]" : "bg-[#f6e6e1] text-[#8a3324]"}`}>
            {result.text}
          </p>
        )}
      </div>
    </section>
  );
}
