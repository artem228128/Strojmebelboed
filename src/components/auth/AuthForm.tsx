"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { login, register, type AuthState } from "@/lib/server/actions";

export const ERR = { invalid: "errInvalid", exists: "errExists", weak: "errWeak", tooMany: "errTooMany", fields: "errFields", badLink: "errBadLink" } as const;

export function AuthForm({ mode, lang, t }: { mode: "login" | "register"; lang: Locale; t: Dict["auth"] }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? login : register, null);
  const next = useSearchParams().get("next") ?? "";
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="next" value={next} />
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="a-name">{t.name}</label>
          <input id="a-name" name="name" required autoComplete="name" className="field" maxLength={120} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="a-email">{t.email}</label>
        <input id="a-email" name="email" type="email" required autoComplete="email" defaultValue={state?.email ?? ""} className="field" spellCheck={false} />
      </div>
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="a-phone">{t.phone}</label>
          <input id="a-phone" name="phone" type="tel" autoComplete="tel" className="field" />
        </div>
      )}
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label className="label" htmlFor="a-pass">{t.password}</label>
          {mode === "login" && <Link href={`/${lang}/forgot`} className="-my-3 inline-flex min-h-11 items-center text-xs text-muted underline-offset-4 hover:text-ink hover:underline">{t.forgot}</Link>}
        </div>
        <input
          id="a-pass"
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 10 : undefined}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          aria-describedby={mode === "register" ? "a-pass-hint" : undefined}
          className="field"
        />
        {mode === "register" && <p id="a-pass-hint" className="mt-1.5 text-xs text-muted">{t.passwordHint}</p>}
      </div>
      {state?.error && (
        <p role="alert" className="rounded-[12px] bg-[#fbeceb] px-4 py-3 text-sm text-[#8a3324]">{t[ERR[state.error]]}</p>
      )}
      <button type="submit" disabled={pending} className="btn-primary btn-lg w-full disabled:opacity-60">
        {pending ? "…" : mode === "login" ? t.signIn : t.signUp}
      </button>
      <p className="pt-2 text-center text-sm text-muted">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link href={`/${lang}/${mode === "login" ? "register" : "login"}${q}`} className="font-medium text-ink underline underline-offset-4">
          {mode === "login" ? t.signUp : t.signIn}
        </Link>
      </p>
    </form>
  );
}
