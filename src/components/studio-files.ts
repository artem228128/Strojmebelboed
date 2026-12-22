// Upload helpers for the design-studio form. Large photos are shrunk in the browser first, so a phone
// picture (often 5-10 MB) fits the 4 MB a request may carry and still shows every detail of a room.
export const MAX_BYTES = 4 * 1024 * 1024;
export const ACCEPT = ".jpg,.jpeg,.png,.webp,.heic,.heif,.pdf,.dwg,.dxf,.skp";
const OK = new Set(ACCEPT.split(",").map((e) => e.slice(1)));
export const extOk = (name: string) => OK.has(name.split(".").pop()?.toLowerCase() ?? "");

export interface Uploaded { key: string; name: string; size: number }

async function shrink(file: File): Promise<File> {
  if (!/\.(jpe?g|png|webp)$/i.test(file.name) || file.size <= 2 * 1024 * 1024) return file;
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 2560 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export type UploadError = "type" | "too_large" | "failed";

export async function uploadFile(original: File): Promise<Uploaded | UploadError> {
  if (!extOk(original.name)) return "type";
  const file = await shrink(original);
  if (file.size > MAX_BYTES) return "too_large";
  const body = new FormData();
  body.append("file", file);
  try {
    const res = await fetch("/api/uploads", { method: "POST", body });
    if (res.status === 413) return "too_large";
    if (res.status === 415) return "type";
    if (!res.ok) return "failed";
    const d = (await res.json()) as Uploaded;
    return { key: d.key, name: original.name, size: d.size };
  } catch {
    return "failed";
  }
}

export const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
