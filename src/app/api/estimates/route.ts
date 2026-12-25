import { z } from "zod";
import { isLocale, type Locale } from "@/i18n/dict";
import { normalizeConfig, validate } from "@/lib/configurator/engine";
import { getMaterials } from "@/lib/configurator/materials.server";
import { quote } from "@/lib/configurator/pricing.server";
import { ServiceBody } from "@/lib/pricing/service";
import { currentRules } from "@/lib/pricing/store.server";

// The public price of a design. Sizes and choices are checked again here, so a changed request can't
// get a price for something the configurator doesn't allow.
const Body = z.object({ config: z.record(z.string(), z.unknown()), locale: z.string().max(5).optional(), service: ServiceBody.optional() });

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 20_000) return Response.json({ error: "too_large" }, { status: 413 });
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {}
  const parsed = Body.safeParse(json);
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const m = await getMaterials((isLocale(parsed.data.locale ?? "") ? parsed.data.locale : "nl") as Locale);
  try {
    const config = normalizeConfig(parsed.data.config as Parameters<typeof normalizeConfig>[0], m);
    const issues = validate(config, m);
    return Response.json({ ...quote(config, m, await currentRules(), parsed.data.service), issues }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[estimates]", e);
    return Response.json({ error: "invalid" }, { status: 400 });
  }
}
