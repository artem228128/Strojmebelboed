import { isLocale, type Locale } from "@/i18n/dict";
import { getMaterials } from "@/lib/configurator/materials.server";
import { publicMaterials } from "@/lib/configurator/pricing.server";

/** Boards a front can be made of, for the decor picker on the IKEA page. */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("lang") ?? "nl";
  const m = publicMaterials(await getMaterials((isLocale(l) ? l : "nl") as Locale));
  return Response.json({ real: m.real, boards: m.boards.filter((b) => b.usage.includes("front")) }, { headers: { "cache-control": "private, max-age=60" } });
}
