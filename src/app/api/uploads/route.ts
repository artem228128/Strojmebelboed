import { MAX_BYTES, saveUpload, typeOf } from "@/lib/server/uploads";

// One file per request, sent by the design-studio form before the brief itself. Only photos, PDFs
// and drawings, at most 4 MB (the form shrinks large photos first). The answer is the private key
// the brief then refers to.
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) return Response.json({ error: "too_large" }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !file.size) return Response.json({ error: "invalid" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 413 });
  if (!typeOf(file.name)) return Response.json({ error: "type" }, { status: 415 });
  try {
    return Response.json(await saveUpload(file));
  } catch (e) {
    console.error("[uploads]", e);
    return Response.json({ error: "storage" }, { status: 503 });
  }
}
