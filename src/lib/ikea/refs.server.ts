import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/server/db";
import type { Reference } from "./model";

export type ReferenceRow = Reference & { active: number; created_at: string; by_name: string | null };
const COLS = "r.id, r.series, r.part, r.nominal_w, r.nominal_h, r.opening, r.width, r.height, r.module, r.template, r.source, r.active, r.created_at";
export const activeReferences = () => db.all<Reference>(`SELECT ${COLS} FROM ikea_rules r WHERE r.active = 1`);
export const listReferences = () => db.all<ReferenceRow>(`SELECT ${COLS}, u.name AS by_name FROM ikea_rules r LEFT JOIN users u ON u.id = r.by_id ORDER BY r.active DESC, r.series, r.part, r.nominal_h, r.nominal_w LIMIT 2000`);
export async function addReference(x: Omit<Reference, "id">, by: string) {
  await db.run(
    "INSERT INTO ikea_rules (id, series, part, nominal_w, nominal_h, opening, width, height, module, template, source, by_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    randomUUID(), x.series, x.part, x.nominal_w, x.nominal_h, x.opening, x.width, x.height, x.module, x.template, x.source, by,
  );
}
/** A reference is switched off, never deleted or changed: requests already made point to it. */
export const toggleReference = (id: string) => db.run("UPDATE ikea_rules SET active = 1 - active WHERE id = ?", id);
