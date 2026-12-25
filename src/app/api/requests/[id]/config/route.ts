import { currentUser, isStaff } from "@/lib/server/auth";
import { getRequest } from "@/lib/server/repo";

// The design a client sent from the configurator, for staff to open. Works for clients without an
// account too: their design lives only in the request.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!isStaff(u)) return Response.json({ error: "not_found" }, { status: 404 });
  const r = await getRequest((await params).id);
  const sent = r?.payload ? (JSON.parse(r.payload) as { project?: { config?: unknown; service?: unknown } }).project : null;
  const config = sent?.config;
  if (!r || !config) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ project: { id: r.id, name: r.name, config, service: sent?.service, updated_at: r.updated_at, mine: false } }, { headers: { "cache-control": "no-store" } });
}
