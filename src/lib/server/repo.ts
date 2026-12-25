// Projects and requests (studio briefs, configurator hand-offs, catalogue orders).
import { randomBytes, randomUUID } from "node:crypto";
import { addDays, addWorkdays, today } from "@/lib/dates";
import type { Topic } from "@/lib/topics";
import { db, now } from "./db";
import type { Role, User } from "./auth";

export type ProjectStatus = "draft" | "submitted" | "in_review" | "approved" | "in_production" | "delivered";
export type RequestKind = "configurator" | "studio" | "order";
export type RequestStatus = "new" | "in_progress" | "waiting_client" | "done" | "cancelled";
export const REQUEST_STATUSES: RequestStatus[] = ["new", "in_progress", "waiting_client", "done", "cancelled"];
/** What has to happen next on an open request. */
export const NEXT_STEPS = ["contact", "measure", "design", "offer", "wait_client", "other"] as const;
export type NextStep = (typeof NEXT_STEPS)[number];
export const ROLES: Role[] = ["client", "designer", "technologist", "admin"];

export interface ProjectRow { id: string; owner_id: string; name: string; config: string; total: number; status: ProjectStatus; created_at: string; updated_at: string }
export interface RequestRow {
  id: string; kind: RequestKind; user_id: string | null; project_id: string | null; name: string; email: string; phone: string | null; city: string | null;
  message: string | null; payload: string | null; status: RequestStatus; locale: string; assignee_id: string | null; created_at: string; updated_at: string;
  topic: Topic | null; postcode: string | null; source: string | null; request_key: string | null; request_hash: string | null;
  next_step: NextStep | null; next_note: string | null; due_on: string | null; close_reason: string | null;
  assignee_name?: string | null;
}

// ---- projects
export function listProjects(ownerId: string) {
  return db.all<ProjectRow>("SELECT * FROM projects WHERE owner_id = ? ORDER BY updated_at DESC", ownerId);
}
export function getProject(id: string) {
  return db.get<ProjectRow>("SELECT * FROM projects WHERE id = ?", id);
}
/** Creates or updates a project the user owns. Returns null if the id belongs to someone else. */
export async function saveProject(ownerId: string, p: { id?: string; name: string; config: unknown; total: number; rules: number }) {
  const existing = p.id ? await getProject(p.id) : undefined;
  if (existing && existing.owner_id !== ownerId) return null;
  if (existing) {
    await db.run("UPDATE projects SET name = ?, config = ?, total = ?, updated_at = ? WHERE id = ?", p.name, JSON.stringify(p.config), p.total, now(), existing.id);
    if (existing.config !== JSON.stringify(p.config)) await addVersion(existing.id, p);
    return existing.id;
  }
  const id = p.id && /^[\w-]{8,64}$/.test(p.id) ? p.id : randomUUID();
  await db.run("INSERT INTO projects (id, owner_id, name, config, total) VALUES (?, ?, ?, ?, ?)", id, ownerId, p.name, JSON.stringify(p.config), p.total);
  await addVersion(id, p);
  return id;
}
/** Keeps every saved state of a project: an earlier one can be opened again. */
async function addVersion(projectId: string, p: { config: unknown; total: number; rules: number }) {
  await db.run(
    "INSERT INTO project_versions (project_id, n, config, total, rules_rev) SELECT ?, COALESCE(MAX(n), 0) + 1, ?, ?, ? FROM project_versions WHERE project_id = ?",
    projectId, JSON.stringify(p.config), p.total, p.rules, projectId,
  );
}
export interface VersionRow { project_id: string; n: number; total: number; created_at: string }
export const listVersions = (ownerId: string) =>
  db.all<VersionRow>("SELECT v.project_id, v.n, v.total, v.created_at FROM project_versions v JOIN projects p ON p.id = v.project_id WHERE p.owner_id = ? ORDER BY v.n DESC LIMIT 500", ownerId);
export const getVersion = (projectId: string, n: number) => db.get<{ config: string }>("SELECT config FROM project_versions WHERE project_id = ? AND n = ?", projectId, n);

/** A design anyone with the link can open: sizes and choices only, nothing about the person. */
export async function shareDesign(config: unknown, total: number) {
  const token = randomBytes(16).toString("base64url");
  await db.run("INSERT INTO shared_designs (token, config, total, expires_on) VALUES (?, ?, ?, ?)", token, JSON.stringify(config), total, addDays(today(), 180));
  return token;
}
export const getShared = (token: string) => db.get<{ config: string; created_at: string }>("SELECT config, created_at FROM shared_designs WHERE token = ? AND expires_on >= ?", token, today());
export async function deleteProject(ownerId: string, id: string) {
  return (await db.run("DELETE FROM projects WHERE id = ? AND owner_id = ?", id, ownerId)) > 0;
}

// ---- requests
export interface NewRequest {
  kind: RequestKind; locale: string; userId: string | null; name: string; email: string; phone?: string | null; city?: string | null; message?: string | null; payload?: unknown;
  topic?: Topic | null; postcode?: string | null; source?: string | null; key?: string | null; hash?: string | null;
}
/**
 * Saves a request once per key. The same key again returns the first request (created: false), or a
 * conflict if the content differs. A new request starts with its next step: answer within one working
 * day. When only one person works here, it is theirs at once.
 */
export async function createRequest(r: NewRequest): Promise<{ id: string; created: boolean; conflict?: boolean }> {
  const id = randomUUID();
  const staff = await listStaff();
  const n = await db.run(
    `INSERT INTO requests (id, kind, locale, user_id, name, email, phone, city, message, payload, topic, postcode, source, request_key, request_hash, assignee_id, next_step, due_on)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'contact', ?) ON CONFLICT DO NOTHING`,
    id, r.kind, r.locale, r.userId, r.name, r.email, r.phone || null, r.city || null, r.message || null, r.payload === undefined ? null : JSON.stringify(r.payload),
    r.topic ?? null, r.postcode || null, r.source || null, r.key ?? null, r.hash ?? null, staff.length === 1 ? staff[0].id : null, addWorkdays(today(), 1),
  );
  if (n) return { id, created: true };
  const first = r.key ? await db.get<{ id: string; request_hash: string | null }>("SELECT id, request_hash FROM requests WHERE request_key = ?", r.key) : undefined;
  if (!first) throw new Error("request not saved");
  return { id: first.id, created: false, conflict: first.request_hash !== (r.hash ?? null) };
}
export async function linkProject(requestId: string, projectId: string) {
  await db.run("UPDATE requests SET project_id = ? WHERE id = ?", projectId, requestId);
  await db.run("UPDATE projects SET status = 'submitted', updated_at = ? WHERE id = ? AND status = 'draft'", now(), projectId);
}
/** The short number people see and quote: the start of the id. */
export const refOf = (id: string) => id.slice(0, 8).toUpperCase();

export function listMyRequests(user: User) {
  return db.all<RequestRow>("SELECT * FROM requests WHERE user_id = ? OR email = ? COLLATE NOCASE ORDER BY created_at DESC", user.id, user.email);
}
export function listRequests(filter: { status?: RequestStatus | "open"; kind?: RequestKind; topic?: Topic; assignee?: string }) {
  const where: string[] = [];
  const args: string[] = [];
  if (filter.status === "open") where.push("r.status IN ('new','in_progress','waiting_client')");
  else if (filter.status) {
    where.push("r.status = ?");
    args.push(filter.status);
  }
  if (filter.kind) {
    where.push("r.kind = ?");
    args.push(filter.kind);
    if (filter.kind === "studio") where.push("r.topic IS NULL");
  }
  if (filter.topic) {
    where.push("r.topic = ?");
    args.push(filter.topic);
  }
  if (filter.assignee) {
    where.push("r.assignee_id = ?");
    args.push(filter.assignee);
  }
  const sql = `SELECT r.*, a.name AS assignee_name FROM requests r LEFT JOIN users a ON a.id = r.assignee_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY r.created_at DESC LIMIT 500`;
  return db.all<RequestRow>(sql, ...args);
}
export function getRequest(id: string) {
  return db.get<RequestRow>("SELECT r.*, a.name AS assignee_name FROM requests r LEFT JOIN users a ON a.id = r.assignee_id WHERE r.id = ?", id);
}
export interface RequestPatch { status?: RequestStatus; assignee_id?: string | null; next_step?: NextStep | null; next_note?: string | null; due_on?: string | null; close_reason?: string | null }
/** Changes a request and logs each field that really changed: who, when, from what to what, and why. */
export async function updateRequest(before: RequestRow, patch: RequestPatch, by: string, note?: string | null) {
  const changed = (Object.entries(patch) as [keyof RequestPatch, string | null | undefined][]).filter(([k, v]) => v !== undefined && v !== before[k]);
  if (!changed.length) return;
  await db.run(`UPDATE requests SET ${changed.map(([k]) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, ...changed.map(([, v]) => v ?? null), now(), before.id);
  for (const [k, v] of changed) await db.run("INSERT INTO request_events (request_id, by_id, field, before, after, note) VALUES (?, ?, ?, ?, ?, ?)", before.id, by, k, before[k] ?? null, v ?? null, k === "status" ? note || null : null);
}
export interface EventRow { id: number; field: keyof RequestPatch; before: string | null; after: string | null; note: string | null; created_at: string; by_name: string | null }
export function listEvents(requestId: string) {
  return db.all<EventRow>("SELECT e.*, u.name AS by_name FROM request_events e LEFT JOIN users u ON u.id = e.by_id WHERE e.request_id = ? ORDER BY e.id DESC LIMIT 100", requestId);
}
export async function requestCounts() {
  const rows = await db.all<{ status: string; n: number }>("SELECT status, COUNT(*) n FROM requests GROUP BY status");
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
}

// ---- users (admin)
export function listUsers() {
  return db.all<User>("SELECT id, email, name, phone, role, locale, created_at FROM users ORDER BY created_at DESC LIMIT 1000");
}
export function listStaff() {
  return db.all<Pick<User, "id" | "name" | "role">>("SELECT id, name, role FROM users WHERE role != 'client' ORDER BY name");
}
export async function setRole(id: string, role: Role) {
  await db.run("UPDATE users SET role = ? WHERE id = ?", role, id);
  if (role === "client") await db.run("UPDATE requests SET assignee_id = NULL WHERE assignee_id = ? AND status NOT IN ('done','cancelled')", id);
}
export async function adminCount() {
  return (await db.get<{ n: number }>("SELECT COUNT(*) n FROM users WHERE role = 'admin'"))?.n ?? 0;
}
