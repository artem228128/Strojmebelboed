// Projects and requests (studio briefs, configurator hand-offs, catalogue orders).
import { randomUUID } from "node:crypto";
import { db, now } from "./db";
import type { Role, User } from "./auth";

export type ProjectStatus = "draft" | "submitted" | "in_review" | "approved" | "in_production" | "delivered";
export type RequestKind = "configurator" | "studio" | "order";
export type RequestStatus = "new" | "in_progress" | "waiting_client" | "done" | "cancelled";
export const REQUEST_STATUSES: RequestStatus[] = ["new", "in_progress", "waiting_client", "done", "cancelled"];
export const ROLES: Role[] = ["client", "designer", "technologist", "admin"];

export interface ProjectRow { id: string; owner_id: string; name: string; config: string; total: number; status: ProjectStatus; created_at: string; updated_at: string }
export interface RequestRow {
  id: string; kind: RequestKind; user_id: string | null; project_id: string | null; name: string; email: string; phone: string | null; city: string | null;
  message: string | null; payload: string | null; status: RequestStatus; locale: string; assignee_id: string | null; created_at: string; updated_at: string;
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
export async function saveProject(ownerId: string, p: { id?: string; name: string; config: unknown; total: number }) {
  const existing = p.id ? await getProject(p.id) : undefined;
  if (existing && existing.owner_id !== ownerId) return null;
  if (existing) {
    await db.run("UPDATE projects SET name = ?, config = ?, total = ?, updated_at = ? WHERE id = ?", p.name, JSON.stringify(p.config), p.total, now(), existing.id);
    return existing.id;
  }
  const id = p.id && /^[\w-]{8,64}$/.test(p.id) ? p.id : randomUUID();
  await db.run("INSERT INTO projects (id, owner_id, name, config, total) VALUES (?, ?, ?, ?, ?)", id, ownerId, p.name, JSON.stringify(p.config), p.total);
  return id;
}
export async function deleteProject(ownerId: string, id: string) {
  return (await db.run("DELETE FROM projects WHERE id = ? AND owner_id = ?", id, ownerId)) > 0;
}

// ---- requests
export async function createRequest(r: { kind: RequestKind; locale: string; userId: string | null; projectId?: string | null; name: string; email: string; phone?: string | null; city?: string | null; message?: string | null; payload?: unknown }) {
  const id = randomUUID();
  await db.run(
    "INSERT INTO requests (id, kind, locale, user_id, project_id, name, email, phone, city, message, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id, r.kind, r.locale, r.userId, r.projectId ?? null, r.name, r.email, r.phone ?? null, r.city ?? null, r.message ?? null, r.payload === undefined ? null : JSON.stringify(r.payload),
  );
  if (r.projectId) await db.run("UPDATE projects SET status = 'submitted', updated_at = ? WHERE id = ? AND status = 'draft'", now(), r.projectId);
  return id;
}
export function listMyRequests(user: User) {
  return db.all<RequestRow>("SELECT * FROM requests WHERE user_id = ? OR email = ? COLLATE NOCASE ORDER BY created_at DESC", user.id, user.email);
}
export function listRequests(filter: { status?: RequestStatus | "open"; kind?: RequestKind; assignee?: string }) {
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
export async function updateRequest(id: string, patch: { status?: RequestStatus; assigneeId?: string | null }) {
  if (patch.status) await db.run("UPDATE requests SET status = ?, updated_at = ? WHERE id = ?", patch.status, now(), id);
  if (patch.assigneeId !== undefined) await db.run("UPDATE requests SET assignee_id = ?, updated_at = ? WHERE id = ?", patch.assigneeId, now(), id);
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
