import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth/ResetForms";
import { getDict, isLocale, type Dict, type Locale } from "@/i18n/dict";
import { resetTokenValid } from "@/lib/server/auth";
import { connection } from "next/server";

// The token is in the URL: don't pass it to other sites in the Referer header.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  return { title: getDict((await params).lang).auth.resetTitle, robots: { index: false }, referrer: "no-referrer" };
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ token?: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).auth;
  return (
    <div className="wrap flex justify-center py-12 lg:py-20">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] bg-white p-6 sm:p-10">
        <h1 className="display text-4xl">{t.resetTitle}</h1>
        <div className="mt-8">
          <Suspense fallback={<div className="skel h-48" />}>
            <Body lang={lang} t={t} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function Body({ lang, t, searchParams }: { lang: Locale; t: Dict["auth"]; searchParams: Promise<{ token?: string }> }) {
  await connection();
  const token = (await searchParams).token ?? "";
  if (!token || !(await resetTokenValid(token)))
    return (
      <div className="space-y-5">
        <p role="alert" className="rounded-[12px] bg-[#fbeceb] px-4 py-3 text-sm text-[#8a3324]">{t.errBadLink}</p>
        <Link href={`/${lang}/forgot`} className="btn-primary w-full">{t.sendLink}</Link>
      </div>
    );
  return <ResetForm lang={lang} t={t} token={token} />;
}
