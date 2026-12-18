"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { Bounds, ContactShadows, Html, OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { decorById } from "@/lib/configurator/catalog";
import type { Board } from "@/lib/configurator/materials";
import { BACK_T, KITCHEN, T, kitchenBlocks, kitchenRuns, kitchenWalls, layout, wingsOf, worktopSpans, WALL_MOUNT, type KitchenRun as Run } from "@/lib/configurator/engine";
import type { Config } from "@/lib/configurator/types";

const S = 1 / 1000; // mm → m
const texCache = new Map<string, THREE.Texture>();

function grainTexture(color: string) {
  if (typeof document === "undefined") return null;
  const hit = texCache.get(color);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  const base = new THREE.Color(color);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * c.width;
    const shade = base.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
    g.strokeStyle = `#${shade.getHexString()}`;
    g.globalAlpha = 0.25 + Math.random() * 0.35;
    g.lineWidth = 0.5 + Math.random() * 2.5;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y <= c.height; y += 32) g.lineTo(x + Math.sin(y / 90 + i) * 4, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  texCache.set(color, tex);
  return tex;
}

/** How a decor looks in 3D: its photo when it has one, else its colour (with a drawn grain for wood). */
export type Look = { color: string; image: string | null; gloss: boolean; wood: boolean };

export const lookOf = (b: Board): Look => ({ color: b.color, image: b.image, gloss: b.gloss, wood: b.group === "wood" });
const demoLook = (id: string): Look => {
  const d = decorById(id);
  return { color: d.color, image: null, gloss: false, wood: /oak|walnut|veneer/.test(d.id) };
};

const photoCache = new Map<string, Promise<THREE.Texture>>();
function loadPhoto(src: string) {
  let hit = photoCache.get(src);
  if (!hit) {
    hit = new THREE.TextureLoader().loadAsync(`/api/cfg/texture?src=${encodeURIComponent(src)}`).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; // mirrored tiles hide the seams
      t.anisotropy = 8;
      return t;
    });
    hit.catch(() => photoCache.delete(src));
    photoCache.set(src, hit);
  }
  return hit;
}

function useDecorMaterial(look: Look) {
  const [photo, setPhoto] = useState<{ src: string; tex: THREE.Texture } | null>(null);
  useEffect(() => {
    if (!look.image) return;
    let off = false;
    const src = look.image;
    loadPhoto(src).then((tex) => !off && setPhoto({ src, tex }), () => {});
    return () => {
      off = true;
    };
  }, [look.image]);
  const tex = photo && photo.src === look.image ? photo.tex : null;
  return useMemo(() => {
    const map = tex ?? (look.wood ? grainTexture(look.color) : null);
    return new THREE.MeshStandardMaterial({
      color: map ? "#ffffff" : look.color,
      map,
      roughness: look.gloss ? 0.18 : 0.62,
      metalness: 0,
    });
  }, [tex, look.color, look.wood, look.gloss]);
}

const TILE = 1300; // mm of board one decor photo covers

function Box({ w, h, d, x, y, z, m }: { w: number; h: number; d: number; x: number; y: number; z: number; m: THREE.Material }) {
  const mat = useMemo(() => {
    const std = m as THREE.MeshStandardMaterial;
    if (!std.map || !std.map.image || (std.map as THREE.CanvasTexture).isCanvasTexture) return m;
    const c = std.clone();
    c.map = std.map.clone();
    // Grain runs along the longer side of the face we see most.
    const [a, b] = w >= d ? [w, h] : [d, h];
    c.map.repeat.set(Math.max(a, 1) / TILE, Math.max(b, 1) / TILE);
    c.map.needsUpdate = true;
    return c;
  }, [m, w, h, d]);
  return (
    <mesh position={[x * S, y * S, z * S]} material={mat} castShadow receiveShadow>
      <boxGeometry args={[Math.max(w, 1) * S, Math.max(h, 1) * S, Math.max(d, 1) * S]} />
    </mesh>
  );
}

const metal = new THREE.MeshStandardMaterial({ color: "#9a9a9a", metalness: 0.8, roughness: 0.3 });
const dark = new THREE.MeshStandardMaterial({ color: "#2b2b2b", metalness: 0.4, roughness: 0.5 });
const backMat = new THREE.MeshStandardMaterial({ color: "#d9d3c8", roughness: 0.9 });
const ledMat = new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: "#ffe9b0", emissiveIntensity: 2 });
const glassMat = new THREE.MeshStandardMaterial({ color: "#151515", metalness: 0.6, roughness: 0.15 });
const steelMat = new THREE.MeshStandardMaterial({ color: "#d4d6d8", metalness: 0.35, roughness: 0.35 });
const fridgeMat = new THREE.MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.4 });

function Furniture({ c, doorsOpen, looks, at }: { c: Config; doorsOpen: boolean; looks?: { body: Look; front: Look }; at?: [number, number, number] }) {
  const L = useMemo(() => layout(c), [c]);
  const body = useDecorMaterial(looks?.body ?? demoLook(c.bodyDecor));
  const front = useDecorMaterial(looks?.front ?? demoLook(c.frontDecor));
  const glassy = useMemo(() => {
    const m = front.clone();
    m.transparent = true;
    m.opacity = 0.18;
    m.depthWrite = false;
    return m;
  }, [front]);
  const D = c.depth - BACK_T;
  const innerD = c.doors === "sliding" ? D - 100 : D;
  const y0 = L.plinthH;
  const n = c.sections.length;
  const tallDoor = c.type === "wardrobe" || c.type === "hallway";
  // Where a handle's middle sits on a door: at hand height on tall doors, near the bottom edge on wall units,
  // near the top edge elsewhere. The whole handle stays 60 mm inside the door edge.
  const handleAt = (ly: number, lh: number, size: number) =>
    tallDoor ? Math.min(Math.max(1050, ly + 60 + size / 2), ly + lh - 60 - size / 2) : c.type === "wallcab" ? ly + 60 + size / 2 : ly + lh - 60 - size / 2;
  const pos = at ?? [-c.width / 2, WALL_MOUNT[c.type] ?? 0, -c.depth / 2];

  return (
    <group position={[pos[0] * S, pos[1] * S, pos[2] * S]}>
      {c.plinth && <Box w={c.width - 20} h={L.plinthH - 10} d={T} x={c.width / 2} y={(L.plinthH - 10) / 2} z={c.depth - 60} m={body} />}
      <Box w={c.width} h={L.carcassH} d={BACK_T} x={c.width / 2} y={y0 + L.carcassH / 2} z={BACK_T / 2} m={backMat} />
      {Array.from({ length: n + 1 }).map((_, i) => {
        const x = i === 0 ? T / 2 : L.sections[i - 1].x0 + L.sections[i - 1].width + T / 2;
        return <Box key={`side${i}`} w={T} h={L.carcassH} d={D} x={x} y={y0 + L.carcassH / 2} z={BACK_T + D / 2} m={body} />;
      })}
      {L.sections.map((s, i) => {
        const cx = s.x0 + s.width / 2;
        const inY = y0 + T;
        return (
          <group key={`s${i}`}>
            <Box w={s.width} h={T} d={D} x={cx} y={y0 + T / 2} z={BACK_T + D / 2} m={body} />
            <Box w={s.width} h={T} d={D} x={cx} y={y0 + L.carcassH - T / 2} z={BACK_T + D / 2} m={body} />
            {s.shelves.map((sy, k) => (
              <Box key={`sh${k}`} w={s.width - 2} h={T} d={innerD - 20} x={cx} y={inY + sy + T / 2} z={BACK_T + (innerD - 20) / 2} m={body} />
            ))}
            {s.rod !== null && (
              <mesh position={[cx * S, (inY + s.rod) * S, (BACK_T + innerD / 2) * S]} rotation={[0, 0, Math.PI / 2]} material={metal} castShadow>
                <cylinderGeometry args={[0.012, 0.012, s.width * S, 16]} />
              </mesh>
            )}
            {s.drawers.map((d, k) =>
              s.drawerFronts ? (
                <group key={`dr${k}`}>
                  <Box w={s.width + 2 * T - 3} h={d.h + (2 * T) / s.drawers.length - 3} d={T} x={cx} y={y0 + 1.5 + k * (d.h + (2 * T) / s.drawers.length) + (d.h + (2 * T) / s.drawers.length) / 2} z={c.depth + T / 2} m={front} />
                  {c.handle !== "push" && c.handle !== "gola" && (
                    <Box w={c.handle === "bar" ? 160 : 30} h={12} d={c.handle === "bar" ? 25 : 30} x={cx} y={y0 + k * (d.h + (2 * T) / s.drawers.length) + d.h - 30} z={c.depth + T + 12} m={c.handle === "bar" ? metal : dark} />
                  )}
                </group>
              ) : (
                <Box key={`dr${k}`} w={s.width - 26} h={d.h - 20} d={T} x={cx} y={inY + d.y + d.h / 2} z={BACK_T + innerD - 40} m={front} />
              ),
            )}
            {c.lighting && <Box w={s.width - 60} h={6} d={20} x={cx} y={y0 + L.carcassH - T - 3} z={BACK_T + D - 60} m={ledMat} />}
            {c.sections[i].fill === "tall_oven" && s.appliance && (
              <>
                <Box w={s.width + 2 * T - 3} h={s.appliance.h - 3} d={T} x={cx} y={y0 + s.appliance.y + s.appliance.h / 2} z={c.depth + T / 2} m={glassMat} />
                <Box w={s.width - 60} h={14} d={30} x={cx} y={y0 + s.appliance.y + s.appliance.h - 60} z={c.depth + T + 15} m={steelMat} />
              </>
            )}
            {c.sections[i].fill === "tall_fridge" && s.appliance && (
              <Box w={s.width - 8} h={s.appliance.h - 10} d={D - 40} x={cx} y={y0 + s.appliance.y + s.appliance.h / 2} z={BACK_T + (D - 40) / 2} m={fridgeMat} />
            )}
            {c.sections[i].fill === "oven" && s.drawers[0] && (() => {
              const low = s.drawers[0].h + 2 * T;
              const h = L.carcassH - low - 3;
              return (
                <>
                  <Box w={s.width + 2 * T - 3} h={h} d={T} x={cx} y={y0 + low + h / 2} z={c.depth + T / 2} m={glassMat} />
                  <Box w={s.width - 60} h={14} d={30} x={cx} y={y0 + low + h - 60} z={c.depth + T + 15} m={steelMat} />
                </>
              );
            })()}
          </group>
        );
      })}
      {L.leaves.map((l, i) => {
        const hinged = c.doors === "hinged";
        const leftHinge = i % 2 === 0;
        const pivotX = leftHinge ? l.x : l.x + l.w;
        const angle = hinged && doorsOpen ? (leftHinge ? -1.75 : 1.75) : 0;
        const mat = !hinged && doorsOpen ? glassy : front;
        const localX = leftHinge ? l.w / 2 : -l.w / 2;
        const handleX = leftHinge ? l.w - 40 : -(l.w - 40);
        return (
          <group key={`leaf${i}`} position={[pivotX * S, 0, (l.z + T / 2) * S]} rotation={[0, angle, 0]}>
            <Box w={l.w} h={l.h} d={T} x={localX} y={l.y + l.h / 2} z={0} m={mat} />
            {hinged && c.handle === "bar" && <Box w={12} h={Math.min(320, l.h / 3)} d={25} x={handleX} y={handleAt(l.y, l.h, Math.min(320, l.h / 3))} z={T / 2 + 12} m={metal} />}
            {hinged && c.handle === "knob" && <Box w={30} h={30} d={30} x={handleX} y={handleAt(l.y, l.h, 30)} z={T / 2 + 15} m={dark} />}
          </group>
        );
      })}
      {c.handle === "gola" && c.doors === "hinged" && <Box w={c.width} h={20} d={6} x={c.width / 2} y={y0 + L.carcassH - 10} z={c.depth + T} m={dark} />}
    </group>
  );
}

/** One run of a kitchen in its own coordinates: x along the wall from 0, z from the wall (0) to the front. */
function KitchenRun({ run, doorsOpen, looks, top }: { run: Run; doorsOpen: boolean; looks?: { body: Look; front: Look }; top: THREE.Material }) {
  const c = run.config;
  const blocks = useMemo(() => kitchenBlocks(c), [c]);
  const walls = useMemo(() => kitchenWalls(c), [c]);
  const spans = useMemo(() => worktopSpans(run), [run]);
  const mod = c.width / c.sections.length;
  const topD = Math.max(KITCHEN.worktopD, c.depth + 30);
  const onTop = KITCHEN.baseH + KITCHEN.worktopT;
  return (
    <group>
      {blocks.map((b) => (
        <Furniture key={`b${b.start}`} c={b.config} doorsOpen={doorsOpen} looks={looks} at={[b.x, 0, 0]} />
      ))}
      {spans.map(([x0, x1]) => (
        <Box key={`t${x0}`} w={x1 - x0} h={KITCHEN.worktopT} d={topD} x={(x0 + x1) / 2} y={KITCHEN.baseH + KITCHEN.worktopT / 2} z={topD / 2} m={top} />
      ))}
      {c.sections.map((s, i) => {
        const cx = mod * (i + 0.5);
        if (s.fill === "sink")
          return (
            <group key={`k${i}`}>
              <Box w={Math.min(500, mod - 120)} h={6} d={420} x={cx} y={onTop + 1} z={topD / 2 + 20} m={steelMat} />
              <Box w={30} h={260} d={30} x={cx} y={onTop + 130} z={70} m={steelMat} />
              <Box w={30} h={30} d={170} x={cx} y={onTop + 250} z={150} m={steelMat} />
            </group>
          );
        if (s.fill === "oven")
          return (
            <group key={`k${i}`}>
              <Box w={Math.min(580, mod - 40)} h={6} d={510} x={cx} y={onTop + 3} z={topD / 2 + 10} m={glassMat} />
              {c.upper !== false && (
                <>
                  <Box w={Math.min(600, mod - 20)} h={90} d={480} x={cx} y={KITCHEN.wallBottom + 45} z={240} m={steelMat} />
                  <Box w={280} h={KITCHEN.wallH - 90} d={240} x={cx} y={KITCHEN.wallBottom + 90 + (KITCHEN.wallH - 90) / 2} z={120} m={steelMat} />
                </>
              )}
            </group>
          );
        return null;
      })}
      {walls.map((w, i) => (
        <Furniture key={`w${i}`} c={w.config} doorsOpen={doorsOpen} looks={looks} at={[w.x, KITCHEN.wallBottom, 0]} />
      ))}
    </group>
  );
}

/**
 * A kitchen: base and tall units, worktop with sink and hob, the oven, wall units and the cooker hood.
 * An L- or U-shaped kitchen adds side runs along the side walls, turned to face the room; their
 * worktops start where the main worktop ends.
 */
function Kitchen({ c, doorsOpen, looks }: { c: Config; doorsOpen: boolean; looks?: { body: Look; front: Look; worktop?: Look } }) {
  const top = useDecorMaterial(looks?.worktop ?? { color: "#cfc9c0", image: null, gloss: false, wood: false });
  const runs = useMemo(() => kitchenRuns(c), [c]);
  const x0 = -c.width / 2;
  const z0 = -c.depth / 2;
  return (
    <group>
      {runs.map((r) =>
        r.side === "right" ? (
          // Turned -90°: the run's x goes into the room (+z), its front faces the middle (-x).
          <group key="right" position={[-x0 * S, 0, (z0 + c.depth) * S]} rotation={[0, -Math.PI / 2, 0]}>
            <KitchenRun run={r} doorsOpen={doorsOpen} looks={looks} top={top} />
          </group>
        ) : r.side === "left" ? (
          // Turned +90°: the run's x goes back toward the wall (-z), its front faces the middle (+x).
          <group key="left" position={[x0 * S, 0, (z0 + c.depth + r.config.width) * S]} rotation={[0, Math.PI / 2, 0]}>
            <KitchenRun run={r} doorsOpen={doorsOpen} looks={looks} top={top} />
          </group>
        ) : (
          <group key="main" position={[x0 * S, 0, z0 * S]}>
            <KitchenRun run={r} doorsOpen={doorsOpen} looks={looks} top={top} />
          </group>
        ),
      )}
    </group>
  );
}

/** Size labels, kept outside the re-fitted model so switching types does not tear them down mid-render. */
function Dims({ c }: { c: Config }) {
  return (
    <group position={[(-c.width / 2) * S, (WALL_MOUNT[c.type] ?? 0) * S, (-c.depth / 2) * S]}>
          <Html position={[(c.width / 2) * S, (c.height + 80) * S, c.depth * S]} center zIndexRange={[20, 0]} className="pointer-events-none whitespace-nowrap rounded bg-ink/80 px-2 py-0.5 text-[11px] text-paper">
            {c.width} mm
          </Html>
          <Html position={[(c.width + 90) * S, (c.height / 2) * S, c.depth * S]} center zIndexRange={[20, 0]} className="pointer-events-none whitespace-nowrap rounded bg-ink/80 px-2 py-0.5 text-[11px] text-paper">
            {c.height} mm
          </Html>
          <Html position={[(c.width + 40) * S, 20 * S, (c.depth / 2) * S]} center zIndexRange={[20, 0]} className="pointer-events-none whitespace-nowrap rounded bg-ink/80 px-2 py-0.5 text-[11px] text-paper">
            {c.depth} mm
          </Html>
    </group>
  );
}

/** A corner kitchen is looked at from the open side, so the side run shows its fronts, not its back. */
function CameraAim({ side }: { side: "left" | "right" | "u" | null }) {
  const camera = useThree((st) => st.camera);
  useLayoutEffect(() => {
    const p = camera.position;
    // A U-shaped kitchen is looked into from the middle of the open side, so both side runs show their fronts.
    if (side === "u") return void p.set(0, p.y, Math.hypot(p.x, p.z));
    const want = side === "right" ? -1 : 1;
    if (Math.sign(p.x) !== want) p.set(-p.x, p.y, p.z);
  }, [side, camera]);
  return null;
}

const RM = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(RM);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(RM).matches,
    () => true,
  );
}

export function Viewer({ config, looks, doorsOpen = false, autoRotate = false, dims = true, interactive = true, ground = "#efe9e0", margin = 1.25, zoom = true }: { config: Config; looks?: { body: Look; front: Look; worktop?: Look }; doorsOpen?: boolean; autoRotate?: boolean; dims?: boolean; interactive?: boolean; ground?: string; margin?: number; zoom?: boolean }) {
  const reduced = useReducedMotion();
  const span = Math.max(config.width, config.type === "kitchen" ? 2200 + (config.wing?.length ?? 0) * 0.5 : config.height) * S;
  const kitchen = config.type === "kitchen";
  const wings = wingsOf(config);
  const mount = WALL_MOUNT[config.type] ?? 0;
  const tall = kitchen ? (config.upper === false ? KITCHEN.baseH + 600 : KITCHEN.wallBottom + KITCHEN.wallH) : config.height;
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [span * 0.55, span * 0.55, span * 1.45], fov: 38 }} gl={{ preserveDrawingBuffer: true }}>
      <color attach="background" args={[ground]} />
      <hemisphereLight args={["#ffffff", "#c9b9a3", 0.9]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-1} />
      <directionalLight position={[-4, 2, 3]} intensity={0.5} />
      <CameraAim side={!kitchen ? null : wings.length === 2 ? "u" : (wings[0]?.side ?? null)} />
      <Bounds key={`${config.type}-${config.sections.length}-${wings.map((w) => `${w.side}${w.sections.length}`).join("-")}`} fit clip observe margin={margin} maxDuration={0.6}>
        {config.type === "kitchen" ? <Kitchen c={config} doorsOpen={doorsOpen} looks={looks} /> : <Furniture c={config} doorsOpen={doorsOpen} looks={looks} />}
      </Bounds>
      {dims && <Dims c={config} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
      <ContactShadows position={[0, 0.001, 0]} opacity={0.45} scale={10} blur={2.4} far={3} />
      {(mount > 0 || kitchen) && (
        <mesh position={[0, (mount + tall / 2) * S, (-config.depth / 2 - 1) * S]} receiveShadow>
          <planeGeometry args={[(config.width + 1600) * S, (tall + 1400) * S]} />
          <meshStandardMaterial color={ground} roughness={1} />
        </mesh>
      )}
      {kitchen &&
        wings.map((w) => (
          <mesh
            key={w.side}
            position={[((w.side === "left" ? -1 : 1) * (config.width / 2 + 1)) * S, tall / 2 * S, (-config.depth / 2 + (w.length + 800) / 2) * S]}
            rotation={[0, (w.side === "left" ? 1 : -1) * (Math.PI / 2), 0]}
            receiveShadow
          >
            <planeGeometry args={[(w.length + 800) * S, (tall + 1400) * S]} />
            <meshStandardMaterial color={ground} roughness={1} />
          </mesh>
        ))}
      <OrbitControls makeDefault enabled={interactive} autoRotate={autoRotate && !reduced} autoRotateSpeed={0.6} target={[0, (mount + tall / 2) * S, 0]} minDistance={0.8} maxDistance={10} maxPolarAngle={Math.PI / 2 - 0.02} enablePan={interactive} enableZoom={interactive && zoom} />
    </Canvas>
  );
}
