"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { partName } from "@/lib/configurator/partName";
import { FILLS, FIXED_FILLS, KITCHEN_FILLS, LIMITS, PRESETS, cornerIndexes, hardware, isWall, parts, pick, quote, validate } from "@/lib/configurator/engine";
import { boardById, type MaterialSet, type Slot } from "@/lib/configurator/materials";
import { useMe } from "@/components/auth/useMe";
import { useConfigurator, useHydrated } from "@/lib/configurator/store";
import type { Config, DoorType, HandleType } from "@/lib/configurator/types";
import { fmt, type Dict, type Locale } from "@/i18n/dict";
import { AiAssistant } from "./AiAssistant";
import { DecorPicker } from "./DecorPicker";
import { HardwarePicker } from "./HardwarePicker";
import { SendDialog } from "./SendDialog";
import { SpecOutput } from "./SpecOutput";
import { lookOf } from "./Viewer";

const Viewer = dynamic(() => import("./Viewer").then((m) => m.Viewer), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-cream" />,
});

const eur = (v: number, lang: string) => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(v);

type Tab = "size" | "layout" | "fronts" | "materials" | "hardware" | "extras";

// Units as the catalogue sells them, in the visitor's language.
const UNIT: Record<string, Record<Locale, string>> = {
  лист: { en: "sheet", nl: "plaat", es: "tablero", ru: "лист" },
  "м.п.": { en: "m", nl: "m", es: "m", ru: "м" },
  шт: { en: "pc", nl: "st.", es: "ud.", ru: "шт." },
  "к-т": { en: "set", nl: "set", es: "juego", ru: "компл." },
  "уп.": { en: "pack", nl: "pak", es: "paquete", ru: "уп." },
};

/** Worktop photos are product shots, not textures: the 3D gets a colour read from the worktop's name. */
function worktopLook(name: string) {
  const n = name.toLowerCase();
  const color = /чорн|черн|black|zwart|negro|графіт|graphite|антрацит|anthrac|базальт|basalt/.test(n) ? "#2e2d2c"
    : /дуб|oak|eiken|roble|горіх|орех|walnut|noten|nogal|дерев|wood/.test(n) ? "#b48a5c"
    : /бетон|concrete|beton|hormig|сір|сер|grey|gray|grijs|gris|сталь|steel|staal|acero/.test(n) ? "#a9a7a3"
    : /бежев|beige|crema|кремов|sand/.test(n) ? "#ddd2c1"
    : "#ebe8e3";
  return { color, image: null, gloss: false, wood: color === "#b48a5c" };
}

export function Configurator({ lang, t, preset, initial, decor, project, materials: M }: { lang: Locale; t: Dict; preset?: string; initial?: Config; decor?: string; project?: string; materials: MaterialSet }) {
  const s = useConfigurator();
  const c = s.config;
  const kitchen = c.type === "kitchen";
  const corners = cornerIndexes(c);
  const wing = kitchen ? c.wing : undefined;
  const wing2 = wing ? c.wing2 : undefined;
  const sideRun = (): NonNullable<Config["wing2"]> => ({ length: 1800, sections: [{ fill: "drawers", shelves: 0, drawers: 3 }, { fill: "shelves", shelves: 1, drawers: 0 }] });
  const setWing = (w: Partial<NonNullable<Config["wing"]>>) => s.set({ wing: { side: "left", ...sideRun(), ...c.wing, ...w } });
  const setWing2 = (w: Partial<NonNullable<Config["wing2"]>>) => s.set({ wing2: { ...sideRun(), ...c.wing2, ...w } });
  const shape = !wing ? "straight" : wing2 ? "u" : wing.side;
  const setShape = (v: string) => {
    if (v === "straight") return s.set({ wing: undefined, wing2: undefined });
    if (v !== "u") return s.set({ wing: { ...sideRun(), ...c.wing, side: v as "left" | "right" }, wing2: undefined });
    // A U needs a unit at each end of the back wall for the two corners.
    const sections = c.sections.length >= 2 ? c.sections : [...c.sections, { fill: "shelves" as const, shelves: 1, drawers: 0 }];
    s.set({ sections, wing: { ...sideRun(), ...c.wing, side: "left" }, wing2: c.wing2 ?? sideRun() });
  };
  // The side runs with their own setters: one for an L, left and right for a U.
  const sides = !wing ? [] : wing2
    ? [{ key: "left", label: t.cfg.sideLeft, run: wing, set: setWing }, { key: "right", label: t.cfg.sideRight, run: wing2, set: setWing2 }]
    : [{ key: wing.side, label: t.cfg.side, run: wing, set: setWing }];
  const mounted = useHydrated();
  const [tab, setTab] = useState<Tab>("size");
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [savedFlash, setSavedFlash] = useState<false | "local" | "cloud">(false);
  const me = useMe();
  const [sendOpen, setSendOpen] = useState(false);

  useEffect(() => {
    const st = useConfigurator.getState();
    st.loadMaterials(M);
    if (initial) st.replace(initial);
    else if (preset && PRESETS[preset]) st.replace(PRESETS[preset]);
    const b = decor ? M.boards.find((x) => x.sku === decor) : null;
    if (b) st.set(b.usage.includes("front") ? { frontDecor: b.sku } : { bodyDecor: b.sku });
  }, [preset, initial, decor, M]);

  // ?project=<id> opens a project saved in the account.
  useEffect(() => {
    if (!project) return;
    let off = false;
    fetch(`/api/projects/${encodeURIComponent(project)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (off || !d?.project) return;
        const st = useConfigurator.getState();
        st.replace(d.project.config);
        if (d.project.mine) useConfigurator.setState({ projectId: d.project.id, projects: [{ id: d.project.id, name: d.project.name, config: d.project.config, updatedAt: Date.parse(d.project.updated_at) }, ...st.projects.filter((x) => x.id !== d.project.id)] });
      });
    return () => {
      off = true;
    };
  }, [project]);

  const issues = useMemo(() => validate(c, M), [c, M]);
  const q = useMemo(() => quote(c, M), [c, M]);
  const P = useMemo(() => parts(c, M), [c, M]);
  const H = useMemo(() => hardware(c, M), [c, M]);
  const worktopName = c.type === "kitchen" ? pick(M, c, "worktop").name : "";
  const looks = useMemo(
    () => ({ body: lookOf(boardById(M, c.bodyDecor)), front: lookOf(boardById(M, c.frontDecor)), worktop: worktopName ? worktopLook(worktopName) : undefined }),
    [M, c.bodyDecor, c.frontDecor, worktopName],
  );
  const unit = (u: string) => UNIT[u]?.[lang] ?? u;
  const hasErrors = issues.some((i) => i.level === "error");

  if (!mounted) return <div className="h-[70vh] animate-pulse bg-cream" />;

  const save = async () => {
    const id = s.save();
    let cloud = false;
    if (me.user) {
      const p = useConfigurator.getState().projects.find((x) => x.id === id);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, name: p?.name ?? `${c.type} ${c.width}×${c.height}`, config: c, total: q.total }),
      }).catch(() => null);
      cloud = !!res?.ok;
    }
    setSavedFlash(cloud ? "cloud" : "local");
    setTimeout(() => setSavedFlash(false), 2000);
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ config: c, parts: P, hardware: H, quote: q }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `awa-project-${c.type}-${c.width}x${c.height}.json`;
    a.click();
  };

  return (
    <div className="wrap py-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">{t.cfg.title}</h1>
        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={save} className="btn-ghost">{savedFlash ? `✓ ${savedFlash === "cloud" ? t.acc.savedCloud : t.cfg.saved}` : t.cfg.save}</button>
          <button onClick={exportJson} className="btn-ghost">{t.cfg.exportJson}</button>
          <button onClick={() => setSendOpen(true)} className="btn-primary">{t.cfg.send}</button>
        </div>
      </div>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(Object.keys(PRESETS) as (keyof typeof t.cfg.presets)[]).map((k) => (
          <button key={k} onClick={() => s.replace(PRESETS[k])} className={`chip shrink-0 whitespace-nowrap ${c.type === k ? "!border-ink !bg-ink !text-white" : ""}`}>
            {t.cfg.presets[k]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative h-[52svh] min-h-[340px] min-w-0 overflow-hidden rounded-[var(--radius-lg)] bg-[#efe9e0] lg:h-[640px]">
          <Viewer config={c} looks={looks} doorsOpen={doorsOpen} />
          {c.doors !== "none" && (
            <button onClick={() => setDoorsOpen(!doorsOpen)} className="absolute left-4 top-4 btn-ghost !min-h-10 bg-white/90 backdrop-blur">
              {doorsOpen ? t.cfg.showDoors : t.cfg.hideDoors}
            </button>
          )}
          <div className="absolute bottom-4 left-4 rounded-[var(--radius-md)] border border-line bg-white/90 px-4 py-2.5 backdrop-blur">
            <div className="text-xs text-muted">{t.cfg.total}</div>
            <div className="tnum text-2xl font-semibold tracking-tight sm:text-3xl">{eur(q.total, lang)}</div>
          </div>
        </div>

        <div className="card min-w-0">
          <div className="no-scrollbar flex overflow-x-auto border-b border-line text-sm">
            {(Object.keys(t.cfg.tabs) as Tab[]).map((k) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 whitespace-nowrap px-3 py-3 ${tab === k ? "border-b-2 border-oak font-medium" : "text-muted"}`}>
                {t.cfg.tabs[k]}
              </button>
            ))}
          </div>
          <div className="max-h-[580px] space-y-5 overflow-y-auto p-5">
            {tab === "size" && (
              <>
                {(kitchen ? (["width", "depth"] as const) : (["width", "height", "depth"] as const)).map((k) => (
                  <Slider key={k} label={t.cfg[k]} unit={t.cfg.mm} value={c[k]} min={kitchen && k === "depth" ? 500 : LIMITS[k][0]} max={kitchen && k === "depth" ? 650 : LIMITS[k][1]} step={10} onChange={(v) => s.set({ [k]: v } as Partial<Config>)} />
                ))}
                {kitchen && (
                  <Choice label={t.cfg.shape} value={shape} options={t.cfg.shapes} onChange={setShape} />
                )}
                {sides.map(({ key, label, run, set }) => (
                  <div key={key} className="space-y-4">
                    {sides.length > 1 && <div className="font-medium">{label}</div>}
                    <Slider label={t.cfg.sideLength} unit={t.cfg.mm} value={run.length} min={1200} max={4000} step={10} onChange={(v) => set({ length: v })} />
                    <div>
                      <span className="label">{t.cfg.sideModules}</span>
                      <div className="flex items-center gap-3">
                        <button className="btn-ghost px-3 py-1" onClick={() => set({ sections: run.sections.slice(0, -1) })} disabled={run.sections.length <= 1}>−</button>
                        <span className="w-6 text-center">{run.sections.length}</span>
                        <button className="btn-ghost px-3 py-1" onClick={() => set({ sections: [...run.sections, { fill: "shelves", shelves: 1, drawers: 0 }] })} disabled={run.sections.length >= LIMITS.sections[1]}>+</button>
                        <span className="text-xs text-muted">≈ {Math.round((run.length - c.depth - (run.sections.length + 1) * 18) / run.sections.length)} {t.cfg.mm}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {kitchen && <Toggle label={t.cfg.upper} value={c.upper !== false} onChange={(v) => s.set({ upper: v })} />}
                {kitchen && <p className="text-xs text-muted">{t.cfg.kitchenNote}</p>}
                <div>
                  <span className="label">{t.cfg.sections}</span>
                  <div className="flex items-center gap-3">
                    <button className="btn-ghost px-3 py-1" onClick={() => s.removeSection(c.sections.length - 1)} disabled={c.sections.length <= (wing2 ? 2 : 1)}>−</button>
                    <span className="w-6 text-center">{c.sections.length}</span>
                    <button className="btn-ghost px-3 py-1" onClick={s.addSection} disabled={c.sections.length >= LIMITS.sections[1]}>+</button>
                    <span className="text-xs text-muted">≈ {Math.round((c.width - (c.sections.length + 1) * 18) / c.sections.length)} {t.cfg.mm}</span>
                  </div>
                </div>
              </>
            )}
            {tab === "layout" &&
              c.sections.map((sec, i) => (
                <div key={i} className="rounded-[var(--radius-sm)] border border-line p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium">{kitchen ? t.cfg.module : t.cfg.section} {i + 1}</span>
                    {c.sections.length > (wing2 ? 2 : 1) && (
                      <button onClick={() => s.removeSection(i)} className="text-xs text-muted hover:text-[#9c3b2b]">{t.cfg.remove}</button>
                    )}
                  </div>
                  {corners.includes(i) ? (
                    <p className="text-xs text-muted">{t.cfg.cornerNote}</p>
                  ) : (
                  <select className="field" value={sec.fill} onChange={(e) => s.setSection(i, { fill: e.target.value as typeof sec.fill, drawers: e.target.value.startsWith("drawers") && !sec.drawers ? 3 : sec.drawers, shelves: sec.shelves || 3 })}>
                    {(kitchen ? KITCHEN_FILLS : FILLS).map((f) => (
                      <option key={f} value={f}>{t.cfg.fills[f]}</option>
                    ))}
                  </select>
                  )}
                  {!corners.includes(i) && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {!FIXED_FILLS.includes(sec.fill) && (
                      <Counter label={t.cfg.shelves} value={sec.shelves} min={0} max={LIMITS.shelves[1]} onChange={(v) => s.setSection(i, { shelves: v })} />
                    )}
                    {sec.fill.startsWith("drawers") && <Counter label={t.cfg.drawers} value={sec.drawers} min={1} max={LIMITS.drawers[1]} onChange={(v) => s.setSection(i, { drawers: v })} />}
                  </div>
                  )}
                </div>
              ))}
            {tab === "layout" &&
              sides.map(({ key, label, run, set }, k) => {
                const first = c.sections.length + sides.slice(0, k).reduce((a, x) => a + x.run.sections.length, 0);
                return [
                  <div key={`h${key}`} className="pt-1 font-medium">{label}</div>,
                  ...run.sections.map((sec, i) => {
                    const put = (p: Partial<typeof sec>) => set({ sections: run.sections.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                    return (
                      <div key={`${key}${i}`} className="rounded-[var(--radius-sm)] border border-line p-3">
                        <div className="mb-2 font-medium">{t.cfg.module} {first + i + 1}</div>
                        <select className="field" value={sec.fill} onChange={(e) => put({ fill: e.target.value as typeof sec.fill, drawers: e.target.value.startsWith("drawers") && !sec.drawers ? 3 : sec.drawers, shelves: sec.shelves || 1 })}>
                          {KITCHEN_FILLS.map((f) => (
                            <option key={f} value={f}>{t.cfg.fills[f]}</option>
                          ))}
                        </select>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {sec.fill === "shelves" && <Counter label={t.cfg.shelves} value={sec.shelves} min={0} max={LIMITS.shelves[1]} onChange={(v) => put({ shelves: v })} />}
                          {sec.fill.startsWith("drawers") && <Counter label={t.cfg.drawers} value={sec.drawers} min={1} max={LIMITS.drawers[1]} onChange={(v) => put({ drawers: v })} />}
                        </div>
                      </div>
                    );
                  }),
                ];
              })}
            {tab === "fronts" && (
              <>
                {!kitchen && <Choice label={t.cfg.doors} value={c.doors} options={t.cfg.doorTypes} onChange={(v) => s.set({ doors: v as DoorType })} />}
                <Choice label={t.cfg.handle} value={c.handle} options={t.cfg.handles} onChange={(v) => s.set({ handle: v as HandleType })} />
              </>
            )}
            {tab === "materials" && (
              <>
                <DecorPicker m={M} label={t.cfg.body} usage="body" value={c.bodyDecor} onChange={(v) => s.set({ bodyDecor: v })} t={t.cfg} lang={lang} />
                <DecorPicker m={M} label={t.cfg.front} usage="front" value={c.frontDecor} onChange={(v) => s.set({ frontDecor: v })} t={t.cfg} lang={lang} />
              </>
            )}
            {tab === "hardware" && (
              <HardwarePicker m={M} c={c} items={H} onChange={(slot: Slot, v: string) => s.set({ hw: { ...c.hw, [slot]: v } })} lang={lang} t={t.cfg} unit={unit} />
            )}
            {tab === "extras" && (
              <>
                {!isWall(c) && !kitchen && <Toggle label={t.cfg.plinth} value={c.plinth} onChange={(v) => s.set({ plinth: v })} />}
                <Toggle label={t.cfg.lighting} value={c.lighting} onChange={(v) => s.set({ lighting: v })} />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <AiAssistant lang={lang} t={t.ai} />
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-3 display text-2xl">{t.cfg.checks}</h2>
            {issues.length === 0 ? (
              <p className="text-sm text-[#4d6b45]">✓ {t.cfg.allGood}</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {issues.map((i, k) => (
                  <li key={k} className={`rounded-[var(--radius-sm)] px-3 py-2 ${i.level === "error" ? "bg-[#f6e6e1] text-[#8a3324]" : "bg-[#f5ebdc] text-[#7d4a17]"}`}>
                    {i.level === "error" ? "✕ " : "! "}
                    {fmt(t.issues[i.code as keyof typeof t.issues] ?? i.code, i.params?.part ? { ...i.params, part: partName(String(i.params.part), t.cfg) } : i.params)}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 display text-2xl">{t.cfg.price}</h2>
            <dl className="space-y-1.5 text-sm">
              {q.lines.map((l) => (
                <div key={l.key} className="flex justify-between">
                  <dt className="text-muted">{t.cfg.priceLines[l.key as keyof typeof t.cfg.priceLines]}</dt>
                  <dd>{eur(l.amount, lang)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-line pt-2"><dt>{t.cfg.net}</dt><dd>{eur(q.net, lang)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t.cfg.vat}</dt><dd>{eur(q.vat, lang)}</dd></div>
              <div className="flex justify-between pt-1 display text-3xl"><dt>{t.cfg.total}</dt><dd>{eur(q.total, lang)}</dd></div>
            </dl>
          </section>
        </div>
      </div>

      <SpecOutput c={c} m={M} P={P} H={H} t={t.cfg} lang={lang} unit={unit} />

      {sendOpen && <SendDialog t={t.cfg} hasErrors={hasErrors} onClose={() => setSendOpen(false)} payload={{ config: c, quote: q }} projectId={s.projectId} />}
    </div>
  );
}

function Slider({ label, unit, value, min, max, step, onChange }: { label: string; unit: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        <span className="flex items-center gap-1 text-sm">
          <input type="number" className="tnum w-20 rounded-[var(--radius-sm)] border border-line bg-white px-2 py-1 text-right" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} />
          {unit}
        </span>
      </div>
      <input type="range" className="w-full accent-[var(--oak)]" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost px-3 py-0.5" onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <span className="w-5 text-center text-sm">{value}</span>
        <button className="btn-ghost px-3 py-0.5" onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
    </div>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(options).map(([k, v]) => (
          <button key={k} onClick={() => onChange(k)} className={`rounded-[var(--radius-sm)] border px-3 py-2 text-sm ${value === k ? "border-oak bg-cream" : "border-line hover:border-ink/40"}`}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between">
      <span className="text-sm">{label}</span>
      <input type="checkbox" className="h-5 w-5 accent-[var(--oak)]" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
