// Database: SQLite through libSQL. Locally one file at data/app.db; on a host, a Turso database
// (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN, added by the Vercel integration). Same SQL for both.
// All SQL lives in src/lib/server/*.
import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { createClient, type Client, type InArgs, type InStatement } from "@libsql/client";

// Without Turso on Vercel only /tmp is writable, and it is wiped when an instance stops:
// accounts there are TEMPORARY. Connect Turso for anything real.
// The Vercel integration may prefix the names with the connection name (BEBRA_TURSO_DATABASE_URL).
const envEnding = (suffix: string) => process.env[suffix] ?? Object.entries(process.env).find(([k, v]) => k.endsWith(`_${suffix}`) && v)?.[1];
const REMOTE = envEnding("TURSO_DATABASE_URL");
const REMOTE_TOKEN = envEnding("TURSO_AUTH_TOKEN");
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
  // Catalogue changes made in the admin panel, laid over the supplier's data: an edit of a supplier
  // product (only the fields set), or a product added by hand (is_new = 1, every field set).
  `
  CREATE TABLE IF NOT EXISTS catalog_edits (
    sku TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    is_new INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  `,
  // Requests from the furniture, IKEA, services and business pages (topic), protection against the same
  // request arriving twice (request_key), the next step with its date, and a log of every change.
  `
  ALTER TABLE requests ADD COLUMN topic TEXT;
  ALTER TABLE requests ADD COLUMN postcode TEXT;
  ALTER TABLE requests ADD COLUMN source TEXT;
  ALTER TABLE requests ADD COLUMN request_key TEXT;
  ALTER TABLE requests ADD COLUMN request_hash TEXT;
  ALTER TABLE requests ADD COLUMN next_step TEXT;
  ALTER TABLE requests ADD COLUMN next_note TEXT;
  ALTER TABLE requests ADD COLUMN due_on TEXT;
  ALTER TABLE requests ADD COLUMN close_reason TEXT;
  CREATE UNIQUE INDEX requests_key ON requests(request_key) WHERE request_key IS NOT NULL;
  CREATE INDEX requests_due ON requests(due_on);
  CREATE TABLE request_events (
    id INTEGER PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    field TEXT NOT NULL,
    before TEXT,
    after TEXT,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE INDEX request_events_request ON request_events(request_id, id);
  `,
  // Price rules and supplier price lists (every published version stays), design links and project
  // versions, the IKEA reference and product kits.
  `
  CREATE TABLE price_rules (
    rev INTEGER PRIMARY KEY,
    data TEXT NOT NULL,
    note TEXT,
    by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE price_lists (
    id TEXT PRIMARY KEY,
    rev INTEGER,
    base_rev INTEGER NOT NULL,
    file TEXT NOT NULL,
    hash TEXT NOT NULL,
    data TEXT NOT NULL,
    report TEXT NOT NULL,
    by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    published_at TEXT
  );
  CREATE UNIQUE INDEX price_lists_rev ON price_lists(rev) WHERE rev IS NOT NULL;
  CREATE TABLE shared_designs (
    token TEXT PRIMARY KEY,
    config TEXT NOT NULL,
    total REAL NOT NULL,
    expires_on TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE project_versions (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    n INTEGER NOT NULL,
    config TEXT NOT NULL,
    total REAL NOT NULL,
    rules_rev INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    PRIMARY KEY (project_id, n)
  );
  CREATE TABLE ikea_rules (
    id TEXT PRIMARY KEY,
    series TEXT NOT NULL,
    part TEXT NOT NULL,
    nominal_w INTEGER NOT NULL,
    nominal_h INTEGER NOT NULL,
    opening TEXT NOT NULL,
    width REAL NOT NULL,
    height REAL NOT NULL,
    module TEXT,
    template TEXT NOT NULL,
    source TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  CREATE TABLE kits (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 0,
    by_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
  );
  `,
];

function open() {
  if (REMOTE) return createClient({ url: REMOTE, authToken: REMOTE_TOKEN, intMode: "number" });
  mkdirSync(path.dirname(FILE), { recursive: true });
  return createClient({ url: `file:${FILE}`, intMode: "number" });
}

const statements = (sql: string) => sql.split(";").map((x) => x.trim()).filter(Boolean);

// The version lives in a one-row table (PRAGMA user_version is not available on every host). A
// local file made before this table existed carries its version in user_version: taken over once.
// Everything runs in one write transaction, so two instances starting together can't both migrate.
async function migrate(c: Client) {
  if (!REMOTE) await c.executeMultiple("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  const legacy = REMOTE ? 0 : Number((await c.execute("PRAGMA user_version")).rows[0]?.[0] ?? 0);
  const tx = await c.transaction("write");
  try {
    await tx.execute("CREATE TABLE IF NOT EXISTS schema_version (id INTEGER PRIMARY KEY CHECK (id = 1), v INTEGER NOT NULL)");
    await tx.execute({ sql: "INSERT OR IGNORE INTO schema_version (id, v) VALUES (1, ?)", args: [legacy] });
    const done = Number((await tx.execute("SELECT v FROM schema_version WHERE id = 1")).rows[0]?.[0] ?? 0);
    for (let v = done; v < MIGRATIONS.length; v++) {
      for (const sql of statements(MIGRATIONS[v])) await tx.execute(sql);
      await tx.execute({ sql: "UPDATE schema_version SET v = ? WHERE id = 1", args: [v + 1] });
    }
    await tx.commit();
  } catch (e) {
    await tx.rollback();
    throw e;
  } finally {
    tx.close();
  }
  await importOldLeads(c);
}

// Before the database, requests were appended to data/leads.jsonl. Move them in once.
async function importOldLeads(c: Client) {
  const old = path.join(path.dirname(FILE), "leads.jsonl");
  if (REMOTE || !existsSync(old)) return;
  const ins: InStatement[] = [];
  for (const line of readFileSync(old, "utf8").split("\n")) {
    if (!line.trim()) continue;
    try {
      const { kind, name, email, phone, city, message, at, ...rest } = JSON.parse(line);
      if (!["configurator", "studio", "order"].includes(kind) || !name || !email) continue;
      const when = typeof at === "string" ? at : new Date().toISOString();
      ins.push({
        sql: "INSERT INTO requests (id, kind, name, email, phone, city, message, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        args: [randomUUID(), kind, String(name), String(email), phone ?? null, city ?? null, message ?? null, JSON.stringify(rest), when, when],
      });
    } catch {
      // skip a malformed line
    }
  }
  if (ins.length) await c.batch(ins, "write");
  renameSync(old, old.replace(/\.jsonl$/, ".imported.jsonl"));
}

// One client per server process (kept across dev hot reloads); migrations run once per process.
const g = globalThis as unknown as { __smbLibsql?: Client; __smbReady?: Promise<void> };
const client = (g.__smbLibsql ??= open());
const ready = (g.__smbReady ??= migrate(client).catch((e) => {
  g.__smbReady = undefined; // try again on the next request
  throw e;
}));

type Row = Record<string, unknown>;
async function exec(sql: string, args: InArgs = []) {
  await ready;
  return client.execute({ sql, args });
}

/** Query helpers: rows come back as plain objects. */
export const db = {
  async get<T = Row>(sql: string, ...args: (string | number | null)[]) {
    const r = await exec(sql, args);
    return (r.rows[0] ? { ...r.rows[0] } : undefined) as T | undefined;
  },
  async all<T = Row>(sql: string, ...args: (string | number | null)[]) {
    const r = await exec(sql, args);
    return r.rows.map((x) => ({ ...x })) as T[];
  },
  /** Returns the number of rows changed. */
  async run(sql: string, ...args: (string | number | null)[]) {
    return (await exec(sql, args)).rowsAffected;
  },
};

export const now = () => new Date().toISOString();

/** For /api/health: which database this instance uses, without revealing the address or token. */
export function dbInfo() {
  const fp = REMOTE ? createHash("sha256").update(REMOTE).digest("hex").slice(0, 10) : null;
  return { mode: REMOTE ? "turso" : "file", fingerprint: fp, tokenSet: !!REMOTE_TOKEN };
}
