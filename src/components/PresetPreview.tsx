"use client";
import dynamic from "next/dynamic";
import { PRESETS } from "@/lib/configurator/engine";

const Viewer = dynamic(() => import("./configurator/Viewer").then((m) => m.Viewer), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-transparent" />,
});

export function PresetPreview({ preset, autoRotate = false, ground, margin, interactive = false }: { preset: string; autoRotate?: boolean; ground?: string; margin?: number; interactive?: boolean }) {
  return <Viewer config={PRESETS[preset] ?? PRESETS.wardrobe} autoRotate={autoRotate} dims={false} interactive={interactive} ground={ground} margin={margin} />;
}
