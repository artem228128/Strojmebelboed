// Give a registered account a staff role. The first administrator is made this way;
// after that, administrators change roles in the staff panel (/<lang>/staff/users).
//
//   node scripts/make-admin.mjs someone@example.com            -> admin
//   node scripts/make-admin.mjs someone@example.com designer   -> designer / technologist / client
//
// Works on the local file (data/app.db) or, with TURSO_DATABASE_URL and TURSO_AUTH_TOKEN set,
// on the hosted database: `vercel env pull .env.production.local` then
//   node --env-file=.env.production.local scripts/make-admin.mjs someone@example.com
import path from "node:path";
import { createClient } from "@libsql/client";

const [email, role = "admin"] = process.argv.slice(2);
const ROLES = ["client", "designer", "technologist", "admin"];
if (!email || !ROLES.includes(role)) {
  console.error("usage: node scripts/make-admin.mjs <email> [client|designer|technologist|admin]");
  process.exit(1);
}
const db = process.env.TURSO_DATABASE_URL
  ? createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
  : createClient({ url: `file:${process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db")}` });
const res = await db.execute({ sql: "UPDATE users SET role = ? WHERE email = ? COLLATE NOCASE", args: [role, email.trim()] });
if (!res.rowsAffected) {
  console.error(`No account with ${email}. Register on the site first, then run this again.`);
  process.exit(1);
}
console.log(`${email} is now ${role}${process.env.TURSO_DATABASE_URL ? " (hosted database)" : ""}.`);
