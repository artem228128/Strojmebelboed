import { currentUser, isStaff } from "@/lib/server/auth";
import { readUpload } from "@/lib/server/uploads";

// Staff open a request's files here. Files are private: no one else, the sender included, can read them.
export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (!isStaff(await currentUser())) return new Response("Not found", { status: 404 });
  const key = (await params).key.map(decodeURIComponent).join("/");
  const f = await readUpload(key);
  if (!f) return new Response("Not found", { status: 404 });
  const name = key.split("/").pop()!;
  const inline = /^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type);
  return new Response(Buffer.isBuffer(f.body) ? new Uint8Array(f.body) : (f.body as ReadableStream<Uint8Array<ArrayBuffer>>), {
    headers: {
      "Content-Type": f.type,
      "Content-Length": String(f.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
