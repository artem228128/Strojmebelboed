// Database: SQLite built into Node (node:sqlite), one file at data/app.db.
// All SQL lives in src/lib/server/*; moving to PostgreSQL later means rewriting these files only.
import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// On Vercel the project folder is read-only and only /tmp is writable, and /tmp is wiped when an
// instance stops: accounts and requests there are TEMPORARY until a hosted database is connected.
const FILE = process.env.DATABASE_FILE ?? (process.env.VERCEL ? "/tmp/app.db" : path.join(process.cwd(), "data", "app.db"));

// Each entry runs once, in order; PRAGMA user_version records how many have run.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name TEXT NOT NULL,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('client','designer','technologist','admin')),
    locale TEXT NOT NULL DEFAULT 'nl',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    user_agent TEXT
  );
  CREATE INDEX sessions_user ON sessions(user_id);
  CREATE TABLE projects (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    config TEXT NOT NULL,
    total REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','in_review','approved','in_production','delivered')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE INDEX projects_owner ON projects(owner_id, updated_at DESC);
  CREATE TABLE requests (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('configurator','studio','order')),
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    city TEXT,
    message TEXT,
    payload TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','waiting_client','done','cancelled')),
    assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE INDEX requests_status ON requests(status, created_at DESC);
  CREATE INDEX requests_user ON requests(user_id, created_at DESC);
  `,
  `
  CREATE TABLE password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  );
  ALTER TABLE requests ADD COLUMN locale TEXT NOT NULL DEFAULT 'nl';
  CREATE TABLE email_log (
    id INTEGER PRIMARY KEY,
    kind TEXT NOT NULL,
    to_addr TEXT NOT NULL,
    subject TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('sent','saved','failed')),
    error TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  `,
];

function open() {
  mkdirSync(path.dirname(FILE), { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  return db;
}

// Cheap when there is nothing to do (one PRAGMA read), so it runs on every module load.
function migrate(db: DatabaseSync) {
  const done = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  for (let v = done; v < MIGRATIONS.length; v++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  importOldLeads(db);
}

// Before the database, requests were appended to data/leads.jsonl. Move them in once.
function importOldLeads(db: DatabaseSync) {
  const old = path.join(path.dirname(FILE), "leads.jsonl");
  if (!existsSync(old)) return;
  const ins = db.prepare("INSERT INTO requests (id, kind, name, email, phone, city, message, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  db.exec("BEGIN");
  try {
    for (const line of readFileSync(old, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const { kind, name, email, phone, city, message, at, ...rest } = JSON.parse(line);
        if (!["configurator", "studio", "order"].includes(kind) || !name || !email) continue;
        const when = typeof at === "string" ? at : new Date().toISOString();
        ins.run(randomUUID(), kind, String(name), String(email), phone ?? null, city ?? null, message ?? null, JSON.stringify(rest), when, when);
      } catch {
        // skip a malformed line
      }
    }
    db.exec("COMMIT");
    renameSync(old, old.replace(/\.jsonl$/, ".imported.jsonl"));
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

// One connection per server process (kept across dev hot reloads).
const g = globalThis as unknown as { __smbDb?: DatabaseSync };
export const db = (g.__smbDb ??= open());
migrate(db);

export const now = () => new Date().toISOString();
