import { createHash } from "node:crypto";
import { z } from "zod";
import { quote } from "@/lib/configurator/pricing.server";
import { normalizeConfig } from "@/lib/configurator/engine";
import { getMaterials } from "@/lib/configurator/materials.server";
import { IkeaBody } from "@/lib/ikea/model";
import { priceIkea } from "@/lib/ikea/price.server";
import { activeReferences } from "@/lib/ikea/refs.server";
import { ServiceBody } from "@/lib/pricing/service";
import { currentRules } from "@/lib/pricing/store.server";
import { getItems } from "@/lib/catalog/source";
import { currentUser, tooMany } from "@/lib/server/auth";
import { createRequest, linkProject, refOf, saveProject } from "@/lib/server/repo";
import { getDict, isLocale } from "@/i18n/dict";
import { MAX_BYTES, isKey } from "@/lib/server/uploads";
import { queueMail, siteUrl, staffRecipients } from "@/lib/server/mail";
import { receivedMail, staffMail } from "@/lib/server/mail-templates";
import { TOPICS } from "@/lib/topics";
import { topicLabel } from "@/lib/pages";

// The page the form was sent from (/nl/…, /ru/…) decides the language of the emails.
function pageOf(req: Request) {
  try {
    const path = new URL(req.headers.get("referer") ?? "").pathname;
    const seg = path.split("/")[1];
    return { locale: seg && isLocale(seg) ? seg : ("nl" as const), source: path.slice(0, 200) };
  } catch {
    return { locale: "nl" as const, source: null };
  }
}

// Requests from the site: configurator hand-offs, studio briefs, catalogue orders and the furniture,
// IKEA, services and business pages (kind "studio" with a topic). Staff work them in /[lang]/staff.
const Lead = z.object({
  requestKey: z.string().uuid().optional(),
  kind: z.enum(["configurator", "studio", "order"]),
  topic: z.enum(TOPICS).optional().nullable(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  phone: z.string().max(50).optional().nullable(),
  message: z.string().max(5000).optional().nullable(),
  room: z.string().max(100).optional().nullable(),
  budget: z.string().max(50).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  postcode: z.string().trim().max(12).optional().nullable(),
  company: z.string().trim().max(200).optional().nullable(),
  choices: z.array(z.string().max(40)).max(20).optional(),
  files: z.array(z.object({ key: z.string().max(200).refine((k) => isKey(k) && k.startsWith("studio/")), name: z.string().max(200), size: z.number().int().min(0).max(MAX_BYTES) })).max(10).optional(),
  project: z.object({ config: z.record(z.string(), z.unknown()), service: ServiceBody.optional() }).optional(),
  ikea: IkeaBody.optional(),
  projectId: z.string().max(64).optional().nullable(),
  order: z.array(z.object({ sku: z.string().max(20), name: z.string().max(300).optional(), qty: z.number().int().min(1).max(9999), price: z.number().min(0) })).max(200).optional(),
});

export async function POST(req: Request) {
  const parsed = Lead.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { requestKey, ...d } = parsed.data;
  const raw = JSON.stringify(d);
  if (raw.length > 200_000) return Response.json({ error: "too_large" }, { status: 413 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(`lead:${ip}`, 30, 60 * 60_000)) return Response.json({ error: "busy" }, { status: 429 });
  const user = await currentUser();
  const { locale, source } = pageOf(req);

  const { kind, topic, name, email, phone, city, postcode, message, projectId, project, order, ikea, ...rest } = d;
  // Prices are worked out here; the ones in the browser may be old or changed.
  const m = project ? await getMaterials(locale) : null;
  const config = project && m ? normalizeConfig(project.config as Parameters<typeof normalizeConfig>[0], m) : null;
  const rules = config || ikea ? await currentRules() : null;
  const price = config && m && rules ? quote(config, m, rules, project?.service) : null;
  const fronts = ikea && rules ? priceIkea(ikea, await getMaterials(locale), await activeReferences(), rules, { postcode: postcode ?? undefined }) : null;
  let lines: ((typeof order & object)[number] & { missing?: boolean })[] | undefined = order;
  if (order) {
    const { items } = await getItems(locale, getDict(locale).catalog);
    const by = new Map(items.map((i) => [i.sku, i]));
    // A product taken out of the catalogue since is kept and marked: staff decide, the order isn't lost.
    lines = order.map((l) => {
      const it = by.get(l.sku);
      return it ? { ...l, name: it.name, price: it.price } : { ...l, missing: true };
    });
  }
  const payload = { ...rest, ...(config ? { project: { config, service: project?.service, quote: price } } : {}), ...(fronts ? { ikea: { ...ikea, result: fronts } } : {}), ...(lines ? { order: lines } : {}) };

  const saved = await createRequest({
    kind, topic, locale, userId: user?.id ?? null, name, email, phone, city, postcode, message, source, payload,
    key: requestKey ?? null, hash: requestKey ? createHash("sha256").update(raw).digest("hex") : null,
  });
  if (saved.conflict) return Response.json({ error: "conflict" }, { status: 409 });
  const ref = refOf(saved.id);
  if (!saved.created) return Response.json({ ok: true, id: saved.id, ref });

  // A signed-in client's design is kept as a project in their account, linked to the request.
  if (user && kind === "configurator" && config && price) {
    const pid = await saveProject(user.id, { id: projectId ?? undefined, name: `${config.type} ${config.width}×${config.height}`, config, total: price.total, rules: price.rules });
    if (pid) await linkProject(saved.id, pid);
  }

  // Emails never decide the answer: the request is saved either way.
  try {
    const base = await siteUrl();
    queueMail({ ...receivedMail(locale, name, topic ? "request" : kind, ref, `${base}/${locale}/account`), to: email, kind: "request_received" });
    for (const s of await staffRecipients()) {
      const l = isLocale(s.locale) ? s.locale : "en";
      queueMail({ ...staffMail(l, { kind, topic: topic ? topicLabel(topic, l) : null, name, email, phone, message }, `${base}/${l}/staff/r/${saved.id}`), to: s.email, kind: "staff_new_request" });
    }
  } catch (e) {
    console.error("[leads] emails not sent", e);
  }
  return Response.json({ ok: true, id: saved.id, ref });
}
