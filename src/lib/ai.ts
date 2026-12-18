import Anthropic from "@anthropic-ai/sdk";
import { DECORS, HANDLES } from "./configurator/catalog";
import { DEFAULT_CONFIG, FILLS, LIMITS, PRESETS, normalizeConfig } from "./configurator/engine";
import type { Config } from "./configurator/types";

export const MODEL = "claude-opus-5-5";
// Server-side refusal fallback (beta): on a policy decline the API re-runs the request on a fallback model.
export const FALLBACK = { betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[], fallbacks: "default" as const };

let _client: Anthropic | null = null;
export function client() {
  // Credentials: ANTHROPIC_API_KEY on the server, or `ant auth login` on a developer machine.
  _client ??= new Anthropic();
  return _client;
}

const LANG_NAMES: Record<string, string> = { nl: "Dutch", en: "English", es: "Spanish", ru: "Russian" };
export const langName = (l: string) => LANG_NAMES[l] ?? "English";

export const PRODUCT_RULES = `Strojmebelboed makes bespoke cabinet furniture from 18 mm decor board (EU production, NL/EU delivery and installation).
Product types: "wardrobe" (deep, hanging clothes), "sideboard" (low, living/dining), "bookcase" (open or with doors, shallow).
Size limits (mm): width ${LIMITS.width.join("–")}, height ${LIMITS.height.join("–")}, depth ${LIMITS.depth.join("–")}. Max panel length 2780 mm.
Sections are vertical compartments of equal width. Each inner section must be 250–1000 mm wide (ideal 450–900). Use 1–8 sections.
Section fills: ${FILLS.join(", ")}.
- shelves: N evenly spaced shelves. rod: hat shelf + hanging rail (needs depth ≥ 520 and tall section). rod_shelf: rail + shelves below (short hanging).
- drawers: section filled with N external drawers (own fronts, no door). drawers_shelves: N internal drawers (180 mm) at the bottom + shelves above.
Doors: hinged, sliding (depth ≥ 500, width ≥ 1000, no gola handle), none. Hinged doors above 2400 mm carcass are not recommended.
Handles: ${Object.keys(HANDLES).join(", ")} (push = handle-less push-to-open). Plinth (100 mm) and LED lighting are booleans.
Decors (id — name — usage): ${DECORS.map((d) => `${d.id} — ${d.name} — ${d.usage.join("/")}`).join("; ")}.
Body decor must be a decor with "body" usage. Typical depths: wardrobe 600 (sliding 620–650), sideboard 400–500, bookcase 300–380.`;

const sectionSchema = {
  type: "object",
  additionalProperties: false,
  required: ["fill", "shelves", "drawers"],
  properties: {
    fill: { type: "string", enum: FILLS },
    shelves: { type: "integer" },
    drawers: { type: "integer" },
  },
};

export const DESIGN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["config", "explanation"],
  properties: {
    explanation: { type: "string", description: "Short explanation for the client of what was designed and why, including any assumptions (2–5 sentences)." },
    config: {
      type: "object",
      additionalProperties: false,
      required: ["type", "width", "height", "depth", "sections", "doors", "bodyDecor", "frontDecor", "handle", "plinth", "lighting"],
      properties: {
        type: { type: "string", enum: Object.keys(PRESETS) },
        width: { type: "integer" },
        height: { type: "integer" },
        depth: { type: "integer" },
        sections: { type: "array", items: sectionSchema },
        doors: { type: "string", enum: ["hinged", "sliding", "none"] },
        bodyDecor: { type: "string", enum: DECORS.filter((d) => d.usage.includes("body")).map((d) => d.id) },
        frontDecor: { type: "string", enum: DECORS.map((d) => d.id) },
        handle: { type: "string", enum: Object.keys(HANDLES) },
        plinth: { type: "boolean" },
        lighting: { type: "boolean" },
      },
    },
  },
} as const;

// ---------- offline quick parser (used when the AI service is not configured) ----------

export function quickParse(text: string, current?: Config): { config: Config; explanation: string } {
  const s = text.toLowerCase().replace(/,(\d)/g, ".$1");
  const base: Config = { ...(current ?? DEFAULT_CONFIG) };
  const has = (...words: string[]) => words.some((w) => s.includes(w));

  if (has("тв-", "тв ", "телевиз", "tv-", "tv ", "tv-meubel", "mueble de tv")) Object.assign(base, PRESETS.tvunit);
  else if (has("обув", "schoen", "zapat", "shoe")) Object.assign(base, PRESETS.shoe);
  else if (has("прихож", "передпок", "hal ", "halkast", "recibidor", "hallway")) Object.assign(base, PRESETS.hallway);
  else if (has("навесн", "навісн", "hangkast", "de pared", "wall cabinet")) Object.assign(base, PRESETS.wallcab);
  else if (has("навесная полка", "навісна полиця", "настенная полка", "полка на стену", "wandplank", "estante de pared", "wall shelf")) Object.assign(base, PRESETS.wallshelf);
  else if (has("комод", "тумб", "dressoir", "aparador", "sideboard", "commode")) Object.assign(base, PRESETS.sideboard);
  else if (has("стеллаж", "книж", "boekenkast", "librer", "bookcase", "shelving", "estanter")) Object.assign(base, PRESETS.bookcase);
  else if (has("шкаф", "гардероб", "kast", "armario", "wardrobe", "closet")) Object.assign(base, PRESETS.wardrobe);

  const toMm = (v: number, unit?: string) => {
    if (unit?.startsWith("m") && !unit.startsWith("mm")) return v * 1000;
    if (unit?.startsWith("c") || unit?.startsWith("с")) return v * 10;
    if (unit?.startsWith("mm") || unit?.startsWith("мм")) return v;
    if (unit === "м") return v * 1000;
    return v < 10 ? v * 1000 : v < 400 ? v * 10 : v;
  };
  const triple = s.match(/(\d+(?:\.\d+)?)\s*[x×х*]\s*(\d+(?:\.\d+)?)\s*[x×х*]\s*(\d+(?:\.\d+)?)\s*(mm|мм|cm|см|m|м)?/);
  if (triple) {
    base.width = toMm(+triple[1], triple[4]);
    base.height = toMm(+triple[2], triple[4]);
    base.depth = toMm(+triple[3], triple[4]);
  } else {
    const nums = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(mm|мм|cm|см|m\b|м\b|meter|metro|метр)?/g)].map((m) => toMm(+m[1], m[2])).filter((v) => v >= 250 && v <= 4000);
    if (nums[0]) base.width = nums[0];
    if (nums[1]) base.height = nums[1];
    if (nums[2] && nums[2] <= 700) base.depth = nums[2];
  }
  if (has("купе", "schuif", "corred", "sliding")) base.doors = "sliding";
  else if (has("без двер", "zonder deur", "sin puert", "no door", "open ")) base.doors = "none";
  const decor = (
    [
      [["орех", "noten", "nogal", "walnut"], "walnut-lincoln"],
      [["светл", "licht", "claro", "light oak", "sand"], "oak-gladstone"],
      [["дуб", "eiken", "eik", "roble", "oak"], "oak-halifax"],
      [["бел", "wit", "blanc", "white"], "white-w980"],
      [["черн", "графит", "zwart", "negro", "black", "graphite"], "graphite-u961"],
      [["сер", "grijs", "gris", "grey", "gray", "кашемир"], "cashmere-u702"],
      [["зел", "groen", "verde", "green", "sage"], "sage-u636"],
    ] as const
  ).find(([w]) => has(...w));
  if (decor) base.frontDecor = decor[1];
  if (has("без руч", "greeploos", "sin tirador", "handleless", "handle-less", "push")) base.handle = "push";
  if (has("подсвет", "verlicht", "luz", "led", "light")) base.lighting = true;

  const n = Math.max(1, Math.min(8, Math.ceil((base.width - 18) / 900)));
  if (base.type === "wardrobe") {
    const wantDrawers = has("ящик", "lade", "cajon", "cajón", "drawer");
    base.sections = Array.from({ length: n }, (_, i) =>
      i === Math.floor(n / 2) && wantDrawers ? { fill: "drawers_shelves" as const, shelves: 4, drawers: 3 } : i % 2 === 0 ? { fill: "rod_shelf" as const, shelves: 2, drawers: 0 } : { fill: "shelves" as const, shelves: 5, drawers: 0 },
    );
  } else {
    base.sections = Array.from({ length: n }, (_, i) => ({ ...(PRESETS[base.type].sections[i % PRESETS[base.type].sections.length]) }));
  }
  return { config: normalizeConfig(base), explanation: "" };
}
