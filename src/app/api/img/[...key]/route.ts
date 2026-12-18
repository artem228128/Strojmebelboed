import { readUpload } from "@/lib/server/uploads";

// Product photos added in the admin panel. Public, but only the catalog area: brief files stay private.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.map(decodeURIComponent).join("/");
  if (!key.startsWith("catalog/")) return new Response("Not found", { status: 404 });
  const f = await readUpload(key);
  if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return new Response("Not found", { status: 404 });
  return new Response(Buffer.isBuffer(f.body) ? new Uint8Array(f.body) : (f.body as ReadableStream<Uint8Array<ArrayBuffer>>), {
    headers: { "Content-Type": f.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
