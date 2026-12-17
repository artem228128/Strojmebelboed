"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { Dict, Locale } from "@/i18n/dict";
import { requestReset, resetPassword, type AuthState } from "@/lib/server/actions";
import { ERR } from "./AuthForm";

export function ForgotForm({ lang, t }: { lang: Locale; t: Dict["auth"] }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestReset, null);
  if (state?.sent)
    return (
      <div className="space-y-5">
        <p role="status" className="rounded-[12px] bg-[#e9f5ec] px-4 py-3 text-sm text-[#226b35]">{t.linkSent}</p>
        <Link href={`/${lang}/login`} className="btn-ghost w-full">{t.backToLogin}</Link>
      </div>
    );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <div>
        <label className="label" htmlFor="f-email">{t.email}</label>
        <input id="f-email" name="email" type="email" required autoComplete="email" spellCheck={false} defaultValue={state?.email ?? ""} className="field" />
      </div>
      {state?.error && <p role="alert" className="rounded-[12px] bg-[#fbeceb] px-4 py-3 text-sm text-[#8a3324]">{t[ERR[state.error]]}</p>}
      <button type="submit" disabled={pending} className="btn-primary btn-lg w-full disabled:opacity-60">{pending ? "…" : t.sendLink}</button>
      <p className="pt-2 text-center text-sm"><Link href={`/${lang}/login`} className="text-muted underline underline-offset-4 hover:text-ink">{t.backToLogin}</Link></p>
    </form>
  );
}

export function ResetForm({ lang, t, token }: { lang: Locale; t: Dict["auth"]; token: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(resetPassword, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="r-pass">{t.newPassword}</label>
        <input id="r-pass" name="password" type="password" required minLength={10} autoComplete="new-password" aria-describedby="r-hint" className="field" />
        <p id="r-hint" className="mt-1.5 text-xs text-muted">{t.passwordHint}</p>
      </div>
      {state?.error && (
        <p role="alert" className="rounded-[12px] bg-[#fbeceb] px-4 py-3 text-sm text-[#8a3324]">
          {t[ERR[state.error]]}
          {state.error === "badLink" && <> <Link href={`/${lang}/forgot`} className="font-medium underline underline-offset-4">{t.sendLink}</Link></>}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn-primary btn-lg w-full disabled:opacity-60">{pending ? "…" : t.savePassword}</button>
    </form>
  );
}
