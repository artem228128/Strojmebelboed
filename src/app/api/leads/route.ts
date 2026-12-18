import { z } from "zod";
import { quote } from "@/lib/configurator/engine";
import { normalizeConfig } from "@/lib/configurator/engine";
import { getMaterials } from "@/lib/configurator/materials.server";
import { currentUser } from "@/lib/server/auth";
import { createRequest, saveProject } from "@/lib/server/repo";
import { isLocale } from "@/i18n/dict";
import { MAX_BYTES, isKey } from "@/lib/server/uploads";
import { queueMail, siteUrl, staffRecipients } from "@/lib/server/mail";
import { receivedMail, staffMail } from "@/lib/server/mail-templates";

// The page the form was sent from (/nl/…, /ru/…) decides the language of the emails.
function localeOf(req: Request) {
  try {
    const seg = new URL(req.headers.get("referer") ?? "").pathname.split("/")[1];
    return seg && isLocale(seg) ? seg : "nl";
  } catch {
    return "nl";
  }
}

// Requests from the site: configurator hand-offs, design studio briefs and catalogue orders.
// Stored in the database; staff work them in /[lang]/staff.
const Lead = z.object({
  kind: z.enum(["configurator", "studio", "order"]),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200),
  phone: z.string().max(50).optional().nullable(),
  message: z.string().max(5000).optional().nullable(),
  room: z.string().max(100).optional().nullable(),
  budget: z.string().max(50).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  files: z.array(z.object({ key: z.string().max(200).refine((k) => isKey(k) && k.startsWith("studio/")), name: z.string().max(200), size: z.number().int().min(0).max(MAX_BYTES) })).max(10).optional(),
  project: z.unknown().optional(),
  projectId: z.string().max(64).optional().nullable(),
  order: z.array(z.object({ sku: z.string().max(20), name: z.string().max(300).optional(), qty: z.number().int().min(1).max(9999), price: z.number().min(0) })).max(200).optional(),
});

export async function POST(req: Request) {
  const parsed = Lead.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const d = parsed.data;
  if (JSON.stringify(d).length > 200_000) return Response.json({ error: "too_large" }, { status: 413 });
  const user = await currentUser();

  // A signed-in client's configurator design is kept as a project in their account, linked to the request.
  let projectId: string | null = null;
  const cfg = (d.project as { config?: unknown } | undefined)?.config;
  if (user && d.kind === "configurator" && cfg && typeof cfg === "object") {
    const m = await getMaterials(localeOf(req));
    const config = normalizeConfig(cfg as Parameters<typeof normalizeConfig>[0], m);
    projectId = await saveProject(user.id, { id: d.projectId ?? undefined, name: `${config.type} ${config.width}×${config.height}`, config, total: quote(config, m).total });
  }

  const { kind, name, email, phone, city, message, projectId: _p, ...rest } = d;
  void _p;
  const locale = localeOf(req);
  const id = await createRequest({ kind, locale, userId: user?.id ?? null, projectId, name, email, phone, city, message, payload: rest });

  // Emails never decide the answer: the request is saved either way.
  try {
    const base = await siteUrl();
    queueMail({ ...receivedMail(locale, name, kind, `${base}/${locale}/account`), to: email, kind: "request_received" });
    for (const s of await staffRecipients()) {
      const l = isLocale(s.locale) ? s.locale : "en";
      queueMail({ ...staffMail(l, { kind, name, email, phone, message }, `${base}/${l}/staff/r/${id}`), to: s.email, kind: "staff_new_request" });
    }
  } catch (e) {
    console.error("[leads] emails not sent", e);
  }
  return Response.json({ ok: true, id });
}
