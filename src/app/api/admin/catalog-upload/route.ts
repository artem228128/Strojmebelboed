import { currentUser } from "@/lib/server/auth";
import { MAX_BYTES, saveUpload } from "@/lib/server/uploads";

// A product photo from the admin panel. Administrators only; JPG, PNG or WebP up to 4 MB.
export async function POST(req: Request) {
  if ((await currentUser())?.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !file.size) return Response.json({ error: "invalid" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 413 });
  if (!/\.(jpe?g|png|webp)$/i.test(file.name)) return Response.json({ error: "type" }, { status: 415 });
  try {
    const { key } = await saveUpload(file, "catalog");
    return Response.json({ url: `/api/img/${key}` });
  } catch (e) {
    console.error("[catalog-upload]", e);
    return Response.json({ error: "storage" }, { status: 503 });
  }
}
