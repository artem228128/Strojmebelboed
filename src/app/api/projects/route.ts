import { z } from "zod";
import { DEFAULT_LOCALE } from "@/i18n/dict";
import { normalizeConfig } from "@/lib/configurator/engine";
import { getMaterials } from "@/lib/configurator/materials.server";
import { quote } from "@/lib/configurator/pricing.server";
import { currentRules } from "@/lib/pricing/store.server";
import { currentUser } from "@/lib/server/auth";
import { listProjects, saveProject } from "@/lib/server/repo";

const Save = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(1).max(200),
  config: z.record(z.string(), z.unknown()),
});

export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: "auth" }, { status: 401 });
  return Response.json({ projects: (await listProjects(u.id)).map((p) => ({ ...p, config: JSON.parse(p.config) })) });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "auth" }, { status: 401 });
  const parsed = Save.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  if (JSON.stringify(parsed.data.config).length > 100_000) return Response.json({ error: "too_large" }, { status: 413 });
  // The stored total is always worked out here, never taken from the browser.
  const m = await getMaterials(DEFAULT_LOCALE);
  const config = normalizeConfig(parsed.data.config as Parameters<typeof normalizeConfig>[0], m);
  const v = await currentRules();
  const id = await saveProject(u.id, { ...parsed.data, config, total: quote(config, m, v).total, rules: v.rev });
  if (!id) return Response.json({ error: "forbidden" }, { status: 403 });
  return Response.json({ id });
}
