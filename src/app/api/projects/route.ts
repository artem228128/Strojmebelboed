import { z } from "zod";
import { currentUser } from "@/lib/server/auth";
import { listProjects, saveProject } from "@/lib/server/repo";

const Save = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(1).max(200),
  config: z.record(z.string(), z.unknown()),
  total: z.number().min(0).max(10_000_000),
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
  const id = await saveProject(u.id, parsed.data);
  if (!id) return Response.json({ error: "forbidden" }, { status: 403 });
  return Response.json({ id });
}
