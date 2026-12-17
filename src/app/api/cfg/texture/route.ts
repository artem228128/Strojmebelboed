// Decor photos for the 3D preview. The supplier's CDN sends no CORS headers, so WebGL cannot
// read them directly: this passes the image through, for the supplier's photo folder only.
const ALLOWED = /^https:\/\/viyar\.ua\/upload\/[\w\-./]+\.(jpe?g|png|webp)$/i;

export async function GET(req: Request) {
  const src = new URL(req.url).searchParams.get("src") ?? "";
  if (!ALLOWED.test(src) || src.includes("..")) return new Response("bad source", { status: 400 });
  const res = await fetch(src, { headers: { accept: "image/*" } }).catch(() => null);
  if (!res?.ok || !res.headers.get("content-type")?.startsWith("image/")) return new Response("not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "content-type": res.headers.get("content-type")!,
      "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
