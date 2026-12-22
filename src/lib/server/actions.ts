"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isLocale } from "@/i18n/dict";
import { checkCredentials, consumeResetToken, createResetToken, createUser, currentUser, endSession, findUserByEmail, isStaff, startSession, tooMany, type Role } from "./auth";
import { queueMail, siteUrl } from "./mail";
import { NOTIFY_STATUSES, resetMail, statusMail } from "./mail-templates";
import { isDay } from "@/lib/dates";
import { adminCount, getRequest, NEXT_STEPS, REQUEST_STATUSES, ROLES, setRole, updateRequest, type NextStep, type RequestStatus } from "./repo";

export type AuthState = { error?: "invalid" | "exists" | "weak" | "tooMany" | "fields" | "badLink"; email?: string; sent?: boolean } | null;

const lang = (v: FormDataEntryValue | null) => (typeof v === "string" && isLocale(v) ? v : "nl");
// Only same-site paths, never "//host" or absolute URLs.
const safeNext = (v: FormDataEntryValue | null, l: string) => (typeof v === "string" && /^\/(?!\/)[\w\-./?=&%]*$/.test(v) ? v : `/${l}/account`);
const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

export async function login(_: AuthState, f: FormData): Promise<AuthState> {
  const l = lang(f.get("lang"));
  const email = String(f.get("email") ?? "").trim();
  const password = String(f.get("password") ?? "");
  if (!email || !password) return { error: "fields", email };
  if (tooMany(`login:${await ip()}`, 20) || tooMany(`login:${email.toLowerCase()}`)) return { error: "tooMany", email };
  const user = await checkCredentials(email, password);
  if (!user) return { error: "invalid", email };
  await startSession(user.id);
  redirect(safeNext(f.get("next"), l));
}

const Register = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  password: z.string().max(200),
});

export async function register(_: AuthState, f: FormData): Promise<AuthState> {
  const l = lang(f.get("lang"));
  const parsed = Register.safeParse({ name: f.get("name"), email: f.get("email"), phone: f.get("phone") || undefined, password: f.get("password") });
  const email = String(f.get("email") ?? "");
  if (!parsed.success) return { error: "fields", email };
  if (parsed.data.password.length < 10) return { error: "weak", email };
  if (tooMany(`register:${await ip()}`, 10, 60 * 60_000)) return { error: "tooMany", email };
  if (await findUserByEmail(parsed.data.email)) return { error: "exists", email };
  const id = await createUser({ ...parsed.data, locale: l });
  await startSession(id);
  redirect(safeNext(f.get("next"), l));
}

// Always answers "sent", whether or not the email has an account, so the form can't be used to find accounts.
export async function requestReset(_: AuthState, f: FormData): Promise<AuthState> {
  const l = lang(f.get("lang"));
  const email = String(f.get("email") ?? "").trim();
  if (!z.string().email().safeParse(email).success) return { error: "fields", email };
  if (tooMany(`reset:${await ip()}`, 10, 60 * 60_000) || tooMany(`reset:${email.toLowerCase()}`, 3, 60 * 60_000)) return { error: "tooMany", email };
  const user = await findUserByEmail(email);
  if (user) {
    const token = await createResetToken(user.id);
    const m = resetMail(user.locale || l, `${await siteUrl()}/${l}/reset?token=${token}`);
    queueMail({ ...m, to: user.email, kind: "password_reset" });
  }
  return { sent: true, email };
}

export async function resetPassword(_: AuthState, f: FormData): Promise<AuthState> {
  const l = lang(f.get("lang"));
  const token = String(f.get("token") ?? "");
  const password = String(f.get("password") ?? "");
  if (password.length < 10 || password.length > 200) return { error: "weak" };
  if (tooMany(`resetpw:${await ip()}`, 20)) return { error: "tooMany" };
  const userId = await consumeResetToken(token, password);
  if (!userId) return { error: "badLink" };
  await startSession(userId);
  redirect(`/${l}/account`);
}

export async function logout(f: FormData) {
  await endSession();
  redirect(`/${lang(f.get("lang"))}`);
}

// ---- staff
async function staffOrThrow() {
  const u = await currentUser();
  if (!isStaff(u)) throw new Error("forbidden");
  return u;
}

// Tell the client when their request moves on (not for "new": that is the state it started in).
async function notifyStatus(id: string, before: RequestStatus) {
  const r = await getRequest(id);
  if (!r || r.status === before || !(NOTIFY_STATUSES as readonly string[]).includes(r.status)) return;
  const m = statusMail(r.locale, r.name, r.status as (typeof NOTIFY_STATUSES)[number], `${await siteUrl()}/${r.locale}/account`);
  queueMail({ ...m, to: r.email, kind: `status_${r.status}` });
}

const refresh = () => {
  revalidatePath("/[lang]/staff", "page");
  revalidatePath("/[lang]/staff/today", "page");
  revalidatePath("/[lang]/staff/r/[id]", "page");
};

export async function setRequestStatus(f: FormData) {
  const me = await staffOrThrow();
  const id = String(f.get("id"));
  const status = String(f.get("status")) as RequestStatus;
  const r = await getRequest(id);
  if (!r || !REQUEST_STATUSES.includes(status)) return;
  const reason = String(f.get("reason") ?? "").trim().slice(0, 500);
  const closed = status === "done" || status === "cancelled";
  // A closed request has nothing left to do; a refusal keeps its reason.
  await updateRequest(r, { status, close_reason: status === "cancelled" ? reason || null : null, ...(closed ? { next_step: null, next_note: null, due_on: null } : {}) }, me.id, reason);
  await notifyStatus(id, r.status);
  refresh();
}

export async function assignRequest(f: FormData) {
  const me = await staffOrThrow();
  const id = String(f.get("id"));
  const r = await getRequest(id);
  if (!r) return;
  const to = f.get("to") === "none" ? null : me.id;
  // Taking a new request starts work on it; taking one in another state keeps that state.
  await updateRequest(r, { assignee_id: to, status: to && r.status === "new" ? "in_progress" : undefined }, me.id);
  await notifyStatus(id, r.status);
  refresh();
}

/** Sets what happens next on a request and when. */
export async function setNextStep(f: FormData) {
  const me = await staffOrThrow();
  const r = await getRequest(String(f.get("id")));
  const step = String(f.get("step")) as NextStep;
  const due = String(f.get("due") ?? "");
  if (!r || !NEXT_STEPS.includes(step) || !isDay(due)) return;
  await updateRequest(r, { next_step: step, next_note: String(f.get("note") ?? "").trim().slice(0, 300) || null, due_on: due, assignee_id: r.assignee_id ?? me.id }, me.id);
  refresh();
}

/** Moves the date only, straight from the Today list. */
export async function moveDue(f: FormData) {
  const me = await staffOrThrow();
  const r = await getRequest(String(f.get("id")));
  const due = String(f.get("due") ?? "");
  if (!r || !isDay(due)) return;
  await updateRequest(r, { due_on: due, next_step: r.next_step ?? "contact" }, me.id);
  refresh();
}

export async function changeRole(f: FormData) {
  const me = await staffOrThrow();
  if (me.role !== "admin") throw new Error("forbidden");
  const id = String(f.get("id"));
  const role = String(f.get("role")) as Role;
  if (!ROLES.includes(role)) return;
  // Never leave the platform without an administrator.
  if (id === me.id && role !== "admin" && (await adminCount()) <= 1) return;
  await setRole(id, role);
  revalidatePath("/[lang]/staff", "page");
}
