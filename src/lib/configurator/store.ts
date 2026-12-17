"use client";
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_CONFIG, normalizeConfig } from "./engine";
import { DEMO_SET, type MaterialSet } from "./materials";
import type { Config, Section } from "./types";

export interface Project {
  id: string;
  name: string;
  config: Config;
  updatedAt: number;
}

// The material set the page loaded (the real catalogue); demo until then.
let M: MaterialSet = DEMO_SET;

interface State {
  config: Config;
  /** Called once by the configurator page with the catalogue's materials. */
  loadMaterials: (m: MaterialSet) => void;
  projectId: string | null;
  projects: Project[];
  set: (c: Partial<Config>) => void;
  replace: (c: Partial<Config>) => void;
  setSection: (i: number, s: Partial<Section>) => void;
  addSection: () => void;
  removeSection: (i: number) => void;
  save: (name?: string) => string;
  load: (id: string) => void;
  remove: (id: string) => void;
}

export const useConfigurator = create<State>()(
  persist(
    (set, get) => ({
      config: DEFAULT_CONFIG,
      projectId: null,
      projects: [],
      loadMaterials: (m) => {
        if (M === m) return;
        M = m;
        set({ config: normalizeConfig(get().config, M) });
      },
      set: (c) => set({ config: normalizeConfig({ ...get().config, ...c }, M) }),
      replace: (c) => set({ config: normalizeConfig(c, M), projectId: null }),
      setSection: (i, s) => {
        const sections = get().config.sections.map((x, k) => (k === i ? { ...x, ...s } : x));
        get().set({ sections });
      },
      addSection: () => {
        const { config } = get();
        const width = config.width + Math.round(config.width / config.sections.length);
        get().set({ sections: [...config.sections, { fill: "shelves", shelves: 4, drawers: 0 }], width });
      },
      removeSection: (i) => {
        const { config } = get();
        if (config.sections.length <= 1) return;
        const width = config.width - Math.round(config.width / config.sections.length);
        get().set({ sections: config.sections.filter((_, k) => k !== i), width });
      },
      save: (name) => {
        const { config, projectId, projects } = get();
        const id = projectId ?? crypto.randomUUID();
        const existing = projects.find((p) => p.id === id);
        const p: Project = { id, name: name ?? existing?.name ?? `${config.type} ${config.width}×${config.height}`, config, updatedAt: Date.now() };
        set({ projectId: id, projects: [p, ...projects.filter((x) => x.id !== id)] });
        return id;
      },
      load: (id) => {
        const p = get().projects.find((x) => x.id === id);
        if (p) set({ config: normalizeConfig(p.config, M), projectId: id });
      },
      remove: (id) => set({ projects: get().projects.filter((p) => p.id !== id), projectId: get().projectId === id ? null : get().projectId }),
    }),
    { name: "awa-configurator" },
  ),
);

/** true once the persisted projects/config are loaded from localStorage (always false on the server). */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useConfigurator.persist.onFinishHydration(cb),
    () => useConfigurator.persist.hasHydrated(),
    () => false,
  );
}
