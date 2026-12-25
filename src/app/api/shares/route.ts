import { z } from "zod";
import { DEFAULT_LOCALE } from "@/i18n/dict";
import { normalizeConfig } from "@/lib/configurator/engine";
import { getMaterials } from "@/lib/configurator/materials.server";
import { quote } from "@/lib/configurator/pricing.server";
import { currentRules } from "@/lib/pricing/store.server";
import { tooMany } from "@/lib/server/auth";
import { shareDesign } from "@/lib/server/repo";

const Body = z.object({ config: z.record(z.string(), z.unknown()) });

/** Makes a link to the design as it is now. Works without an account. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 20_000) return Response.json({ error: "too_large" }, { status: 413 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(`share:${ip}`, 30, 60 * 60_000)) return Response.json({ error: "busy" }, { status: 429 });
  try {
    const { config: input } = Body.parse(JSON.parse(raw));
    const m = await getMaterials(DEFAULT_LOCALE);
    const config = normalizeConfig(input as Parameters<typeof normalizeConfig>[0], m);
    const token = await shareDesign(config, quote(config, m, await currentRules()).total);
    return Response.json({ token });
  } catch (e) {
    if (!(e instanceof z.ZodError || e instanceof SyntaxError)) console.error("[shares]", e);
    return Response.json({ error: "invalid" }, { status: 400 });
  }
}
