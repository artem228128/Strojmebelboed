// Accounts and sessions. Passwords: scrypt with a per-user salt. Sessions: a random token in
// an httpOnly cookie; only its SHA-256 is stored, so a leaked database can't be replayed.
import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { db, now } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const COOKIE = "smb_session";
const TTL_DAYS = 30;

export type Role = "client" | "designer" | "technologist" | "admin";
export const STAFF: Role[] = ["designer", "technologist", "admin"];
export interface User { id: string; email: string; name: string; phone: string | null; role: Role; locale: string; created_at: string }

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize("NFKC"), salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const want = Buffer.from(k, "base64");
  const got = await scrypt(pw.normalize("NFKC"), Buffer.from(s, "base64"), want.length, SCRYPT);
  return timingSafeEqual(got, want);
}

// A fixed hash to compare against when the email is unknown, so timing doesn't reveal accounts.
let dummy: string | null = null;
const dummyHash = async () => (dummy ??= await hashPassword(randomUUID()));

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export function findUserByEmail(email: string) {
  return db.get<User & { password_hash: string }>("SELECT * FROM users WHERE email = ?", email.trim());
}

export async function createUser(input: { email: string; name: string; phone?: string | null; password: string; locale: string; role?: Role }) {
  const id = randomUUID();
  await db.run(
    "INSERT INTO users (id, email, name, phone, password_hash, role, locale) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id, input.email.trim(), input.name.trim(), input.phone?.trim() || null, await hashPassword(input.password), input.role ?? "client", input.locale,
  );
  // Requests sent from this email before the account existed now belong to it.
  await db.run("UPDATE requests SET user_id = ? WHERE user_id IS NULL AND email = ? COLLATE NOCASE", id, input.email.trim());
  return id;
}

export async function checkCredentials(email: string, password: string) {
  const u = await findUserByEmail(email);
  const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));
  return ok && u ? u : null;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + TTL_DAYS * 864e5;
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  await db.run("INSERT INTO sessions (token_hash, user_id, expires_at, user_agent) VALUES (?, ?, ?, ?)", sha(token), userId, expires, ua);
  await db.run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.run("DELETE FROM sessions WHERE token_hash = ?", sha(token));
  jar.delete(COOKIE);
}

/** The signed-in user for this request, or null. Request-time only (reads cookies). */
export async function currentUser(): Promise<User | null> {
  await connection(); // request-time only: compares the session expiry with the clock
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await db.get<User & { expires_at: number }>(
    "SELECT u.id, u.email, u.name, u.phone, u.role, u.locale, u.created_at, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
    sha(token),
  );
  if (!row || row.expires_at < Date.now()) return null;
  const { expires_at: _e, ...user } = row;
  void _e;
  return user;
}

// ---- password reset: a random token emailed as a link; only its hash is stored. One hour, one use.
const RESET_TTL = 60 * 60_000;
export async function createResetToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.run("DELETE FROM password_resets WHERE user_id = ? OR expires_at < ?", userId, Date.now());
  await db.run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)", sha(token), userId, Date.now() + RESET_TTL);
  return token;
}

export async function resetTokenValid(token: string) {
  const row = await db.get<{ expires_at: number; used_at: number | null }>("SELECT expires_at, used_at FROM password_resets WHERE token_hash = ?", sha(token));
  return !!row && !row.used_at && row.expires_at > Date.now();
}

/** Sets the new password and signs out every other device. Returns the user id, or null if the link is bad. */
export async function consumeResetToken(token: string, password: string) {
  const row = await db.get<{ user_id: string; expires_at: number; used_at: number | null }>("SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?", sha(token));
  if (!row || row.used_at || row.expires_at < Date.now()) return null;
  const hash = await hashPassword(password);
  // Claim the link first: of two requests racing with the same link, only one changes the password.
  if (!(await db.run("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL", Date.now(), sha(token)))) return null;
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", hash, row.user_id);
  await db.run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
  return row.user_id;
}

export const isStaff = (u: User | null): u is User => !!u && STAFF.includes(u.role);

// Simple per-key attempt limiter for login and registration (per server process).
const attempts = new Map<string, { n: number; until: number }>();
export function tooMany(key: string, max = 8, windowMs = 15 * 60_000) {
  const t = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < t) {
    attempts.set(key, { n: 1, until: t + windowMs });
    return false;
  }
  a.n++;
  return a.n > max;
}

export { now };
