import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";
import { getDict, isLocale, type Locale } from "@/i18n/dict";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const t = getDict((await params).lang).auth;
  return { title: t.registerTitle, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  const lang = (isLocale(raw) ? raw : "nl") as Locale;
  const t = getDict(lang).auth;
  return (
    <div className="wrap flex justify-center py-12 lg:py-20">
      <div className="w-full max-w-md rounded-[var(--radius-lg)] bg-white p-6 sm:p-10">
        <h1 className="display text-4xl">{t.registerTitle}</h1>
        <p className="mt-3 text-muted">{t.registerLead}</p>
        <div className="mt-8">
          <Suspense fallback={<div className="h-72" />}>
            <AuthForm mode="register" lang={lang} t={t} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
