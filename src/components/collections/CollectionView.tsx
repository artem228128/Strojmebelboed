"use client";
import dynamic from "next/dynamic";
import type { Board } from "@/lib/configurator/materials";
import type { Config } from "@/lib/configurator/types";

const Viewer = dynamic(() => import("@/components/configurator/Viewer").then((m) => m.Viewer), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

// Same as the Viewer's lookOf; kept here so this file does not pull three.js into the page bundle.
const lookOf = (b: Board) => ({ color: b.color, image: b.image, gloss: b.gloss, wood: b.group === "wood" });

/** A collection design in 3D, with the real board photos as textures. Turns by drag; the wheel keeps scrolling the page. */
export function CollectionView({ config, body, front, ground, interactive = true, margin = 1.2, doorsOpen = false }: { config: Config; body: Board; front: Board; ground: string; interactive?: boolean; margin?: number; doorsOpen?: boolean }) {
  return <Viewer config={config} looks={{ body: lookOf(body), front: lookOf(front) }} ground={ground} dims={false} interactive={interactive} margin={margin} doorsOpen={doorsOpen} zoom={false} />;
}
