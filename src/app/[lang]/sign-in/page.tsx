import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { PublicPage } from "@/components/public-page";
import { localePath, ROUTES } from "@/i18n/paths";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: `${t.signIn.metaTitle}${t.common.titleSuffix}` };
}

export default async function LoginPage() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  return (
    <PublicPage title={t.signIn.title} legal={t.legal} locale={locale}>
      <LoginForm />
      <div className="flex flex-col gap-4 text-sm text-muted-foreground">
        <p>{t.signIn.forgotPassword}</p>
        <p>
          {t.signIn.noAccount}{" "}
          <Link
            href={localePath(locale, ROUTES.signUp)}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {t.signIn.signUpLink}
          </Link>
        </p>
      </div>
    </PublicPage>
  );
}
