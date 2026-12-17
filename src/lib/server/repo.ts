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
  return db.prepare("SELECT * FROM projects WHERE owner_id = ? ORDER BY updated_at DESC").all(ownerId) as unknown as ProjectRow[];
}
export function getProject(id: string) {
  return db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as ProjectRow | undefined;
}
/** Creates or updates a project the user owns. Returns null if the id belongs to someone else. */
export function saveProject(ownerId: string, p: { id?: string; name: string; config: unknown; total: number }) {
  const existing = p.id ? getProject(p.id) : undefined;
  if (existing && existing.owner_id !== ownerId) return null;
  if (existing) {
    db.prepare("UPDATE projects SET name = ?, config = ?, total = ?, updated_at = ? WHERE id = ?").run(p.name, JSON.stringify(p.config), p.total, now(), existing.id);
    return existing.id;
  }
  const id = p.id && /^[\w-]{8,64}$/.test(p.id) ? p.id : randomUUID();
  db.prepare("INSERT INTO projects (id, owner_id, name, config, total) VALUES (?, ?, ?, ?, ?)").run(id, ownerId, p.name, JSON.stringify(p.config), p.total);
  return id;
}
export function deleteProject(ownerId: string, id: string) {
  return db.prepare("DELETE FROM projects WHERE id = ? AND owner_id = ?").run(id, ownerId).changes > 0;
}

// ---- requests
export function createRequest(r: { kind: RequestKind; locale: string; userId: string | null; projectId?: string | null; name: string; email: string; phone?: string | null; city?: string | null; message?: string | null; payload?: unknown }) {
  const id = randomUUID();
  db.prepare("INSERT INTO requests (id, kind, locale, user_id, project_id, name, email, phone, city, message, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id, r.kind, r.locale, r.userId, r.projectId ?? null, r.name, r.email, r.phone ?? null, r.city ?? null, r.message ?? null, r.payload === undefined ? null : JSON.stringify(r.payload),
  );
  if (r.projectId) db.prepare("UPDATE projects SET status = 'submitted', updated_at = ? WHERE id = ? AND status = 'draft'").run(now(), r.projectId);
  return id;
}
export function listMyRequests(user: User) {
  return db.prepare("SELECT * FROM requests WHERE user_id = ? OR email = ? COLLATE NOCASE ORDER BY created_at DESC").all(user.id, user.email) as unknown as RequestRow[];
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
  return db.prepare(sql).all(...args) as unknown as RequestRow[];
}
export function getRequest(id: string) {
  return db.prepare("SELECT r.*, a.name AS assignee_name FROM requests r LEFT JOIN users a ON a.id = r.assignee_id WHERE r.id = ?").get(id) as RequestRow | undefined;
}
export function updateRequest(id: string, patch: { status?: RequestStatus; assigneeId?: string | null }) {
  if (patch.status) db.prepare("UPDATE requests SET status = ?, updated_at = ? WHERE id = ?").run(patch.status, now(), id);
  if (patch.assigneeId !== undefined) db.prepare("UPDATE requests SET assignee_id = ?, updated_at = ? WHERE id = ?").run(patch.assigneeId, now(), id);
}
export function requestCounts() {
  return Object.fromEntries((db.prepare("SELECT status, COUNT(*) n FROM requests GROUP BY status").all() as { status: string; n: number }[]).map((r) => [r.status, r.n])) as Record<string, number>;
}

// ---- users (admin)
export function listUsers() {
  return db.prepare("SELECT id, email, name, phone, role, locale, created_at FROM users ORDER BY created_at DESC LIMIT 1000").all() as unknown as User[];
}
export function listStaff() {
  return db.prepare("SELECT id, name, role FROM users WHERE role != 'client' ORDER BY name").all() as unknown as Pick<User, "id" | "name" | "role">[];
}
export function setRole(id: string, role: Role) {
  db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
  if (role === "client") db.prepare("UPDATE requests SET assignee_id = NULL WHERE assignee_id = ? AND status NOT IN ('done','cancelled')").run(id);
}
export function adminCount() {
  return (db.prepare("SELECT COUNT(*) n FROM users WHERE role = 'admin'").get() as { n: number }).n;
}
