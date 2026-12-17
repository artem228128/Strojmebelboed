// Give a registered account a staff role. The first administrator is made this way;
// after that, administrators change roles in the staff panel (/<lang>/staff/users).
//
//   node scripts/make-admin.mjs someone@example.com            -> admin
//   node scripts/make-admin.mjs someone@example.com designer   -> designer / technologist / client
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const [email, role = "admin"] = process.argv.slice(2);
const ROLES = ["client", "designer", "technologist", "admin"];
if (!email || !ROLES.includes(role)) {
  console.error("usage: node scripts/make-admin.mjs <email> [client|designer|technologist|admin]");
  process.exit(1);
}
const db = new DatabaseSync(process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db"));
const res = db.prepare("UPDATE users SET role = ? WHERE email = ? COLLATE NOCASE").run(role, email.trim());
if (!res.changes) {
  console.error(`No account with ${email}. Register on the site first, then run this again.`);
  process.exit(1);
}
console.log(`${email} is now ${role}.`);
