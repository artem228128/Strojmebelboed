import { DEFAULT_LOCALE } from "@/i18n/dict";
import { getMaterials } from "@/lib/configurator/materials.server";
import { IkeaBody } from "@/lib/ikea/model";
import { priceIkea } from "@/lib/ikea/price.server";
import { activeReferences } from "@/lib/ikea/refs.server";
import { ServiceBody } from "@/lib/pricing/service";
import { currentRules } from "@/lib/pricing/store.server";

const Body = IkeaBody.extend({ postcode: ServiceBody.shape.postcode });

/** Checks a list of IKEA fronts and prices what can be priced. The reference itself stays on the server. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { postcode, ...list } = parsed.data;
  try {
    const [m, refs, v] = await Promise.all([getMaterials(DEFAULT_LOCALE), activeReferences(), currentRules()]);
    const { rows, quote } = priceIkea(list, m, refs, v, { postcode });
    return Response.json({ rows: rows.map(({ id, status, why }) => ({ id, status, why })), quote }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[estimates/ikea]", e);
    return Response.json({ error: "failed" }, { status: 503 });
  }
}
