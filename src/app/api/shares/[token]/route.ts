import { getShared } from "@/lib/server/repo";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const s = await getShared((await params).token);
  if (!s) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ project: { config: JSON.parse(s.config), mine: false } }, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
