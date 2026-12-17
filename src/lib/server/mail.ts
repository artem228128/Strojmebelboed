// Outgoing email. With SMTP_URL set (any provider: Brevo, Postmark, Mailgun, Gmail…) mail is sent;
// without it, each message is saved to data/outbox/ as an .html file so it can be opened and checked.
// Sending never blocks or fails the user's action: errors are written to the email_log table.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { after } from "next/server";
import nodemailer, { type Transporter } from "nodemailer";
import { db } from "./db";

const FROM = process.env.MAIL_FROM ?? "Strojmebelboed <no-reply@strojmebelboed.nl>";

let transport: Transporter | null | undefined;
function getTransport() {
  if (transport === undefined) transport = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;
  return transport;
}

export interface Mail { to: string; subject: string; html: string; text: string; kind: string }

export async function sendMail(m: Mail) {
  const log = (status: "sent" | "saved" | "failed", error?: string) =>
    void db.run("INSERT INTO email_log (kind, to_addr, subject, status, error) VALUES (?, ?, ?, ?, ?)", m.kind, m.to, m.subject, status, error ?? null).catch(() => {});
  try {
    const t = getTransport();
    if (t) {
      await t.sendMail({ from: FROM, to: m.to, subject: m.subject, html: m.html, text: m.text });
      log("sent");
    } else {
      const dir = process.env.VERCEL ? "/tmp/outbox" : path.join(process.cwd(), "data", "outbox");
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${m.kind}-${Math.random().toString(36).slice(2, 7)}.html`);
      const meta = `<!-- To: ${m.to}\n     Subject: ${m.subject} -->\n`;
      await writeFile(file, meta + m.html);
      console.log(`[mail] SMTP_URL not set; saved ${m.kind} for ${m.to} to ${path.relative(process.cwd(), file)}`);
      log("saved");
    }
  } catch (e) {
    console.error("[mail] failed", m.kind, e);
    log("failed", String(e).slice(0, 500));
  }
}

/** The page answers at once; the email is sent after the response (and the host waits for it). */
export function queueMail(m: Mail) {
  after(() => sendMail(m));
}

/**
 * The site's own address for links in emails. In production it must come from SITE_URL:
 * building it from the request's Host header would let anyone get a password-reset link
 * pointing at their own domain sent to a victim.
 */
export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  // Set by Vercel itself (not by the visitor), so it is as safe as SITE_URL.
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV === "production") throw new Error("SITE_URL must be set in production");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;
}

/** Staff who receive new-request notices: NOTIFY_EMAIL (comma-separated) or every administrator. */
export async function staffRecipients() {
  if (process.env.NOTIFY_EMAIL) return process.env.NOTIFY_EMAIL.split(",").map((e) => ({ email: e.trim(), locale: "en" })).filter((e) => e.email);
  return db.all<{ email: string; locale: string }>("SELECT email, locale FROM users WHERE role = 'admin'");
}
