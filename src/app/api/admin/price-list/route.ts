import { createHash } from "node:crypto";
import { getCosts } from "@/lib/catalog/source";
import { compareList, readList } from "@/lib/pricing/list";
import { currentPriceList, currentRules, listPriceLists, saveDraft } from "@/lib/pricing/store.server";
import { currentUser } from "@/lib/server/auth";

const MAX = 4 * 1024 * 1024; // a Vercel function takes at most 4.5 MB per request

// A supplier price list from the admin panel: checked and kept as a draft. Prices change only when the
// draft is published.
export async function POST(req: Request) {
  const me = await currentUser();
  if (me?.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403 });
  const f = await req.formData().catch(() => null);
  const file = f?.get("file");
  const vat = Number(f?.get("vat"));
  const currency = f?.get("currency") === "EUR" ? "EUR" : "UAH";
  if (!(file instanceof File) || !file.size || !Number.isFinite(vat) || vat < 0 || vat > 50) return Response.json({ error: "invalid" }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "tooLarge" }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder("windows-1251").decode(bytes); // what Excel saves here by default
  }
  const read = readList(text, vat, currency);
  if (!read) return Response.json({ error: "noColumns" }, { status: 422 });
  try {
    const hash = createHash("sha256").update(bytes).update(`|${vat}|${currency}`).digest("hex");
    const [known, active, rules, lists] = await Promise.all([getCosts(), currentPriceList(true), currentRules(true), listPriceLists()]);
    if (active.rev && lists[0]?.hash === hash) return Response.json({ error: "same" }, { status: 409 });
    const { merged, report } = compareList(read, active.prices, known, rules.rules.uahPerEur);
    return Response.json({ id: await saveDraft({ base: active.rev, file: file.name.slice(0, 200), hash, prices: merged, report, by: me.id }) });
  } catch (e) {
    console.error("[price-list]", e);
    return Response.json({ error: "failed" }, { status: 503 });
  }
}
