"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { partName } from "@/lib/configurator/partName";
import { FILLS, FIXED_FILLS, KITCHEN_FILLS, LIMITS, PRESETS, cornerIndexes, hardware, isWall, parts, pick, validate } from "@/lib/configurator/engine";
import { boardById, type MaterialSet, type Slot } from "@/lib/configurator/materials";
import { useEstimate } from "@/lib/configurator/useEstimate";
import { useMe } from "@/components/auth/useMe";
import { useConfigurator, useHydrated } from "@/lib/configurator/store";
import type { Config, DoorType, HandleType, Quote } from "@/lib/configurator/types";
import { fmt, type Dict, type Locale } from "@/i18n/dict";
import { AiAssistant } from "./AiAssistant";
import { DecorPicker } from "./DecorPicker";
import { HardwarePicker } from "./HardwarePicker";
import { SendDialog } from "./SendDialog";
import { SpecOutput } from "./SpecOutput";
import { Select } from "@/components/ui/Select";
import { Qty } from "@/components/catalog/Qty";
import { Arrow } from "@/components/Arrow";
import { PriceBox, ServiceFields } from "@/components/PriceBox";
import { missingText, quoteTexts } from "@/lib/quote-texts";
import { ShareLink } from "./ShareLink";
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

export function Configurator({ lang, t, preset, initial, decor, project, request, share, version, estimate, materials: M }: { lang: Locale; t: Dict; preset?: string; initial?: Config; decor?: string; project?: string; request?: string; share?: string; version?: string; estimate?: Quote; materials: MaterialSet }) {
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
  const [service, setService] = useState({ assembly: true, postcode: "" });
  const [linkGone, setLinkGone] = useState(false);
  const x = quoteTexts(lang);

  useEffect(() => {
    const st = useConfigurator.getState();
    st.loadMaterials(M);
    if (initial) st.replace(initial);
    else if (preset && PRESETS[preset]) st.replace(PRESETS[preset]);
    const b = decor ? M.boards.find((x) => x.sku === decor) : null;
    if (b) st.set(b.usage.includes("front") ? { frontDecor: b.sku } : { bodyDecor: b.sku });
  }, [preset, initial, decor, M]);

  // ?project=<id> opens a project saved in the account; ?request=<id> lets staff open the design a
  // client sent, whether or not that client has an account; ?d=<token> opens a shared link.
  useEffect(() => {
    if (!project && !request && !share) return;
    let off = false;
    fetch(project ? `/api/projects/${encodeURIComponent(project)}${version ? `?v=${encodeURIComponent(version)}` : ""}` : request ? `/api/requests/${encodeURIComponent(request)}/config` : `/api/shares/${encodeURIComponent(share!)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (off) return;
        if (!d?.project) return setLinkGone(true);
        const st = useConfigurator.getState();
        st.replace(d.project.config);
        // The client's choice of installation and place comes with the request, so staff see the same price.
        if (d.project.service) setService((cur) => ({ ...cur, ...d.project.service }));
        if (d.project.mine) useConfigurator.setState({ projectId: d.project.id, projects: [{ id: d.project.id, name: d.project.name, config: d.project.config, updatedAt: Date.parse(d.project.updated_at) }, ...st.projects.filter((x) => x.id !== d.project.id)] });
      });
    return () => {
      off = true;
    };
  }, [project, request, share, version]);

  const issues = useMemo(() => validate(c, M), [c, M]);
  const { q, pending, failed } = useEstimate(c, lang, mounted, estimate, service);
  const P = useMemo(() => parts(c, M), [c, M]);
  const H = useMemo(() => hardware(c, M), [c, M]);
  const worktopName = c.type === "kitchen" ? pick(M, c, "worktop").name : "";
  const looks = useMemo(
    () => ({ body: lookOf(boardById(M, c.bodyDecor)), front: lookOf(boardById(M, c.frontDecor)), worktop: worktopName ? worktopLook(worktopName) : undefined }),
    [M, c.bodyDecor, c.frontDecor, worktopName],
  );
  const unit = (u: string) => UNIT[u]?.[lang] ?? u;
  const hasErrors = issues.some((i) => i.level === "error");
  const steps = (label: string) => ({ qty: label, dec: t.catalog.drawer.decrease, inc: t.catalog.drawer.increase });
  const fillOptions = (list: readonly string[]) => list.map((f) => ({ value: f, label: t.cfg.fills[f as keyof typeof t.cfg.fills] }));

  if (!mounted) return <div className="h-[70vh] animate-pulse bg-cream" />;

  const save = async () => {
    const id = s.save();
    let cloud = false;
    if (me.user) {
      const p = useConfigurator.getState().projects.find((x) => x.id === id);
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, name: p?.name ?? `${c.type} ${c.width}×${c.height}`, config: c }),
      }).catch(() => null);
      cloud = !!res?.ok;
    }
    setSavedFlash(cloud ? "cloud" : "local");
    setTimeout(() => setSavedFlash(false), 2000);
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ config: c, parts: P, hardware: H, estimate: pending ? null : q }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `awa-project-${c.type}-${c.width}x${c.height}.json`;
    a.click();
  };

  return (
    <div className="wrap py-8">
      <h1 className="display mb-4 text-4xl">{t.cfg.title}</h1>
      {linkGone && <p className="mb-4 rounded-[var(--radius-sm)] bg-[#f5ebdc] px-4 py-3 text-sm text-[#7d4a17]" role="alert">{x.linkGone}</p>}
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(Object.keys(PRESETS) as (keyof typeof t.cfg.presets)[]).map((k) => (
          <button key={k} type="button" aria-pressed={c.type === k} onClick={() => s.replace(PRESETS[k])} className="chip press shrink-0 whitespace-nowrap">
            {t.cfg.presets[k]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative h-[52svh] min-h-[340px] min-w-0 overflow-hidden rounded-[var(--radius-lg)] bg-[#efe9e0] lg:h-[640px]">
          <Viewer config={c} looks={looks} doorsOpen={doorsOpen} />
          {c.doors !== "none" && (
            <button onClick={() => setDoorsOpen(!doorsOpen)} className="btn-ghost absolute left-4 top-4 !min-h-10 shadow-[0_8px_20px_-12px_rgba(0,0,0,.35)]">
              {doorsOpen ? t.cfg.showDoors : t.cfg.hideDoors}
            </button>
          )}
          <div className="absolute bottom-4 left-4 rounded-[var(--radius-md)] bg-white px-4 py-2.5 shadow-[0_12px_30px_-16px_rgba(0,0,0,.35)]">
            <div className="text-xs text-muted">{q?.status === "incomplete" ? `${x.subtotal} · ${x.without.toLowerCase()} ${missingText(q.missing, lang)}` : t.cfg.total}</div>
            <div aria-live="polite" className={`tnum text-2xl font-semibold tracking-tight transition-opacity duration-150 sm:text-3xl ${pending ? "opacity-45" : ""}`}>{q ? eur(q.total, lang) : "…"}</div>
            {failed && <div className="mt-1 max-w-48 text-xs text-[#9c3b2b]" role="alert">{t.cfg.priceFailed}</div>}
          </div>
        </div>

        <div className="card flex min-w-0 flex-col lg:h-[640px]">
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line p-1.5 text-sm" role="tablist">
            {(Object.keys(t.cfg.tabs) as Tab[]).map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 flex-1 whitespace-nowrap rounded-full px-3.5 transition-[background-color,color,transform] duration-150 active:scale-95 ${tab === k ? "bg-ink font-medium text-white" : "text-muted hover:bg-paper hover:text-ink"}`}>
                {t.cfg.tabs[k]}
              </button>
            ))}
          </div>
          <div key={tab} className="swap-in thin-scroll max-h-[520px] min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 lg:max-h-none" role="tabpanel">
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
                    <Row label={t.cfg.sideModules} hint={`≈ ${Math.round((run.length - c.depth - (run.sections.length + 1) * 18) / run.sections.length)} ${t.cfg.mm}`}>
                      <Qty size="sm" min={1} max={LIMITS.sections[1]} value={run.sections.length} labels={steps(t.cfg.sideModules)} onChange={(n) => set({ sections: n < run.sections.length ? run.sections.slice(0, n) : [...run.sections, ...Array.from({ length: n - run.sections.length }, () => ({ fill: "shelves" as const, shelves: 1, drawers: 0 }))] })} />
                    </Row>
                  </div>
                ))}
                {kitchen && <Toggle label={t.cfg.upper} value={c.upper !== false} onChange={(v) => s.set({ upper: v })} />}
                {kitchen && <p className="text-xs text-muted">{t.cfg.kitchenNote}</p>}
                <Row label={t.cfg.sections} hint={`≈ ${Math.round((c.width - (c.sections.length + 1) * 18) / c.sections.length)} ${t.cfg.mm}`}>
                  <Qty
                    size="sm"
                    min={wing2 ? 2 : 1}
                    max={LIMITS.sections[1]}
                    value={c.sections.length}
                    labels={steps(t.cfg.sections)}
                    onChange={(n) => {
                      const st = useConfigurator.getState();
                      for (let k = c.sections.length; k < n; k++) st.addSection();
                      for (let k = c.sections.length; k > n; k--) st.removeSection(k - 1);
                    }}
                  />
                </Row>
              </>
            )}
            {tab === "layout" &&
              c.sections.map((sec, i) => (
                <div key={i} className="rounded-[var(--radius-md)] border border-line p-3.5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5 font-medium">
                      <span className="tnum grid h-6 min-w-6 place-items-center rounded-full bg-paper px-1.5 text-xs font-semibold">{i + 1}</span>
                      {kitchen ? t.cfg.module : t.cfg.section}
                    </span>
                    {c.sections.length > (wing2 ? 2 : 1) && (
                      <button type="button" onClick={() => s.removeSection(i)} className="-mr-1.5 rounded-full px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-[#f6e6e1] hover:text-[#9c3b2b]">{t.cfg.remove}</button>
                    )}
                  </div>
                  {corners.includes(i) ? (
                    <p className="text-xs text-muted">{t.cfg.cornerNote}</p>
                  ) : (
                  <Select label={`${kitchen ? t.cfg.module : t.cfg.section} ${i + 1}`} value={sec.fill} options={fillOptions(kitchen ? KITCHEN_FILLS : FILLS)} onChange={(v) => s.setSection(i, { fill: v as typeof sec.fill, drawers: v.startsWith("drawers") && !sec.drawers ? 3 : sec.drawers, shelves: sec.shelves || 3 })} />
                  )}
                  {!corners.includes(i) && (
                  <div className="mt-3 space-y-2 empty:hidden">
                    {!FIXED_FILLS.includes(sec.fill) && (
                      <Row label={t.cfg.shelves}><Qty size="sm" min={0} max={LIMITS.shelves[1]} value={sec.shelves} labels={steps(t.cfg.shelves)} onChange={(v) => s.setSection(i, { shelves: v })} /></Row>
                    )}
                    {sec.fill.startsWith("drawers") && <Row label={t.cfg.drawers}><Qty size="sm" min={1} max={LIMITS.drawers[1]} value={sec.drawers} labels={steps(t.cfg.drawers)} onChange={(v) => s.setSection(i, { drawers: v })} /></Row>}
                  </div>
                  )}
                </div>
              ))}
            {tab === "layout" &&
              sides.map(({ key, label, run, set }, k) => {
                const first = c.sections.length + sides.slice(0, k).reduce((a, x) => a + x.run.sections.length, 0);
                return [
                  <div key={`h${key}`} className="pt-2 text-sm font-semibold uppercase tracking-wider text-muted">{label}</div>,
                  ...run.sections.map((sec, i) => {
                    const put = (p: Partial<typeof sec>) => set({ sections: run.sections.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                    return (
                      <div key={`${key}${i}`} className="rounded-[var(--radius-md)] border border-line p-3.5">
                        <div className="mb-3 flex items-center gap-2.5 font-medium">
                          <span className="tnum grid h-6 min-w-6 place-items-center rounded-full bg-paper px-1.5 text-xs font-semibold">{first + i + 1}</span>
                          {t.cfg.module}
                        </div>
                        <Select label={`${t.cfg.module} ${first + i + 1}`} value={sec.fill} options={fillOptions(KITCHEN_FILLS)} onChange={(v) => put({ fill: v as typeof sec.fill, drawers: v.startsWith("drawers") && !sec.drawers ? 3 : sec.drawers, shelves: sec.shelves || 1 })} />
                        <div className="mt-3 space-y-2 empty:hidden">
                          {sec.fill === "shelves" && <Row label={t.cfg.shelves}><Qty size="sm" min={0} max={LIMITS.shelves[1]} value={sec.shelves} labels={steps(t.cfg.shelves)} onChange={(v) => put({ shelves: v })} /></Row>}
                          {sec.fill.startsWith("drawers") && <Row label={t.cfg.drawers}><Qty size="sm" min={1} max={LIMITS.drawers[1]} value={sec.drawers} labels={steps(t.cfg.drawers)} onChange={(v) => put({ drawers: v })} /></Row>}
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
          <div className="space-y-2 border-t border-line p-3">
            <button type="button" onClick={() => setSendOpen(true)} className="btn-primary btn-lg btn-arrow w-full !justify-between pl-6">
              {t.cfg.send}
              <span className="ar" aria-hidden><Arrow /></span>
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={save} className="btn-ghost min-w-0 flex-1 !px-3" aria-live="polite">
                {savedFlash ? (
                  <span className="swap-in inline-flex min-w-0 items-center gap-1.5 text-ok">
                    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
                    <span className="truncate">{savedFlash === "cloud" ? t.acc.savedCloud : t.cfg.saved}</span>
                  </span>
                ) : (
                  <>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d="M6 3h10l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M8 3v5h7V3M8 21v-6h8v6" /></svg>
                    <span className="truncate">{t.cfg.save}</span>
                  </>
                )}
              </button>
              <button type="button" onClick={exportJson} title={t.cfg.exportJson} className="btn-ghost shrink-0 !w-11 !px-0 sm:max-lg:!w-auto sm:max-lg:!px-4">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d="M12 4v11M7 10l5 5 5-5M5 19h14" /></svg>
                <span className="sr-only sm:max-lg:not-sr-only">{t.cfg.exportJson}</span>
              </button>
              <ShareLink config={c} t={x} lang={lang} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <AiAssistant lang={lang} t={t.ai} />
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="mb-3 display text-2xl">{t.cfg.checks}</h2>
            {issues.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-ok">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10.5l4 4 8-9" /></svg>
                {t.cfg.allGood}
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {issues.map((i, k) => (
                  <li key={k} className={`flex gap-2.5 rounded-[var(--radius-sm)] px-3 py-2.5 ${i.level === "error" ? "bg-[#f6e6e1] text-[#8a3324]" : "bg-[#f5ebdc] text-[#7d4a17]"}`}>
                    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="mt-0.5 shrink-0" aria-hidden>
                      <circle cx="10" cy="10" r="7.5" />
                      {i.level === "error" ? <path d="M7.5 7.5l5 5M12.5 7.5l-5 5" /> : <path d="M10 6v5M10 13.8v.2" />}
                    </svg>
                    <span>
                    {fmt(t.issues[i.code as keyof typeof t.issues] ?? i.code, i.params?.part ? { ...i.params, part: partName(String(i.params.part), t.cfg) } : i.params)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-3 display text-2xl">{t.cfg.price}</h2>
            <PriceBox q={q} pending={pending} lang={lang} t={t.cfg} />
            <div className="mt-4 border-t border-line pt-3">
              <ServiceFields id="cfg-pc" assembly={service.assembly} postcode={service.postcode} onChange={(p) => setService((c) => ({ ...c, ...p }))} lang={lang} />
            </div>
          </section>
        </div>
      </div>

      <SpecOutput c={c} m={M} P={P} H={H} t={t.cfg} lang={lang} unit={unit} />

      {sendOpen && <SendDialog t={t.cfg} hasErrors={hasErrors} onClose={() => setSendOpen(false)} payload={{ config: c, service }} projectId={s.projectId} />}
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 text-sm">
        {label}
        {hint && <span className="tnum block text-xs text-muted">{hint}</span>}
      </span>
      {children}
    </div>
  );
}

function Slider({ label, unit, value, min, max, step, onChange }: { label: string; unit: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const p = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">{label}</span>
        <label className="flex items-center gap-1.5 rounded-xl border border-line bg-white py-1 pl-2.5 pr-3 text-sm text-muted transition-[border-color,box-shadow] duration-150 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgb(15_15_15/.08)] hover:border-ink/40">
          <input type="number" aria-label={label} className="no-spin tnum w-14 bg-transparent text-right font-medium text-ink outline-none" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} onBlur={(e) => onChange(Math.max(min, Math.min(max, Math.round(Number(e.target.value) / step) * step || min)))} />
          {unit}
        </label>
      </div>
      <input type="range" aria-label={label} className="range mt-1.5" style={{ ["--p" as string]: `${p}%` }} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <div className="tnum flex justify-between text-[11px] text-muted"><span>{min}</span><span>{max}</span></div>
    </div>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <span className="label">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(options).map(([k, v]) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)} className={`min-h-11 rounded-xl border px-3 py-2 text-sm leading-tight transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97] ${value === k ? "border-ink bg-ink font-medium text-white" : "border-line bg-white hover:border-ink/40"}`}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className="group flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm">
      {label}
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200 ${value ? "bg-ink" : "bg-line group-hover:bg-ink/25"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-[left] duration-200 ${value ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}
