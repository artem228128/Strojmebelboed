// Sends a request from any form. The same content always travels with the same key until it is
// accepted, so a double tap or a retry after a lost answer can't create a second request.
const keys = new Map<string, string>();

export async function sendLead(body: Record<string, unknown>): Promise<{ ref: string } | null> {
  const raw = JSON.stringify(body);
  const requestKey = keys.get(raw) ?? crypto.randomUUID();
  keys.set(raw, requestKey);
  try {
    const res = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, requestKey }) });
    if (!res.ok) return null;
    const d = (await res.json()) as { ref: string };
    keys.delete(raw);
    return { ref: d.ref };
  } catch {
    return null;
  }
}
