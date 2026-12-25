import { currentUser, isStaff } from "@/lib/server/auth";
import { deleteProject, getProject, getVersion } from "@/lib/server/repo";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "auth" }, { status: 401 });
  const p = await getProject((await params).id);
  // Owners see their own projects; staff see every project (to review a client's design).
  if (!p || (p.owner_id !== u.id && !isStaff(u))) return Response.json({ error: "not_found" }, { status: 404 });
  // ?v=2 opens an earlier version; saving it makes a new one.
  const n = Number(new URL(req.url).searchParams.get("v"));
  const old = Number.isInteger(n) && n > 0 ? await getVersion(p.id, n) : undefined;
  return Response.json({ project: { ...p, config: JSON.parse(old?.config ?? p.config), mine: p.owner_id === u.id } });
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "auth" }, { status: 401 });
  return (await deleteProject(u.id, (await params).id)) ? Response.json({ ok: true }) : Response.json({ error: "not_found" }, { status: 404 });
}
