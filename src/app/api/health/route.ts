import { connection } from "next/server";
import { db, dbInfo } from "@/lib/server/db";
import { storage } from "@/lib/server/uploads";

// Is the database reachable, and which one is it? No secrets: only a short fingerprint of the address.
export async function GET() {
  await connection();
  const info = dbInfo();
  try {
    const users = (await db.get<{ n: number }>("SELECT COUNT(*) n FROM users"))?.n ?? 0;
    return Response.json({ ok: true, ...info, users, files: storage() }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ ok: false, ...info, error: String(e).slice(0, 200) }, { status: 500, headers: { "cache-control": "no-store" } });
  }
}
