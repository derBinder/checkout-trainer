import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { PublicPage } from "@/components/public-page";
import { localePath, ROUTES } from "@/i18n/paths";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: `${t.signUp.metaTitle}${t.common.titleSuffix}` };
}

export default async function RegisterPage() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <PublicPage title={t.signUp.title} legal={t.legal} locale={locale}>
      <RegisterForm />
      <p className="text-sm text-muted-foreground">
        {t.signUp.haveAccount}{" "}
        <Link
          href={localePath(locale, ROUTES.signIn)}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {t.signUp.signInLink}
        </Link>
      </p>
    </PublicPage>
  );
}
