import "server-only";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { get, put } from "@vercel/blob";

// Files people attach to a request (room photos, floor plans). They hold personal data, so they are
// stored privately: in a private Vercel Blob store when its token is set, otherwise (development) in
// data/uploads. Nobody gets a direct link; staff open them through /api/files, which checks the role.
const envEnding = (suffix: string) => process.env[suffix] ?? Object.entries(process.env).find(([k, v]) => k.endsWith(`_${suffix}`) && v)?.[1];
const TOKEN = envEnding("BLOB_READ_WRITE_TOKEN");
const LOCAL = path.join(process.cwd(), "data", "uploads");

export const MAX_BYTES = 4 * 1024 * 1024; // a Vercel function takes at most 4.5 MB per request
const TYPES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif",
  pdf: "application/pdf", dwg: "image/vnd.dwg", dxf: "image/vnd.dxf", skp: "application/vnd.sketchup.skp",
};
export const typeOf = (name: string) => TYPES[name.split(".").pop()?.toLowerCase() ?? ""];

/**
 * A key looks like <area>/<uuid>/<name>; anything else is refused before it touches storage.
 * studio: files sent with a brief (private, staff only); catalog: product photos added in the admin
 * panel (shown to everyone through /api/img).
 */
export type Area = "studio" | "catalog";
const KEY = /^(studio|catalog)\/[0-9a-f-]{36}\/[\w.-]{1,120}$/;
export const isKey = (k: string) => KEY.test(k) && !k.includes("..");

const safeName = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "bin";
  const base = name.slice(0, -(ext.length + 1)).normalize("NFKD").replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";
  return `${base}.${ext}`;
};

export const storage = () => (TOKEN ? "blob" : "local");

export async function saveUpload(file: File, area: Area = "studio"): Promise<{ key: string; name: string; size: number; type: string }> {
  const type = typeOf(file.name)!;
  const key = `${area}/${randomUUID()}/${safeName(file.name)}`;
  if (TOKEN) {
    await put(key, file, { access: "private", contentType: type, addRandomSuffix: false, token: TOKEN });
  } else {
    const p = path.join(LOCAL, key);
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, Buffer.from(await file.arrayBuffer()));
  }
  return { key, name: file.name.slice(0, 200), size: file.size, type };
}

export async function readUpload(key: string): Promise<{ body: ReadableStream<Uint8Array> | Buffer; type: string; size: number } | null> {
  if (!isKey(key)) return null;
  const type = typeOf(key) ?? "application/octet-stream";
  if (TOKEN) {
    const r = await get(key, { access: "private", token: TOKEN }).catch(() => null);
    if (!r || r.statusCode !== 200) return null;
    return { body: r.stream, type: r.blob.contentType || type, size: r.blob.size };
  }
  const p = path.join(LOCAL, key);
  if (!p.startsWith(LOCAL + path.sep)) return null;
  const s = await stat(p).catch(() => null);
  if (!s) return null;
  return { body: await readFile(p), type, size: s.size };
}
