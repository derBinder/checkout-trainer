import { PublicFooter } from "@/components/public-footer";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

/** Gerüst der schmalen öffentlichen Seiten (Anmelden, Registrieren, Warten): Überschrift, Inhalt, Fußzeile. */
export function PublicPage({
  title,
  titleClassName = "text-3xl",
  legal,
  locale,
  children,
}: {
  title: React.ReactNode;
  titleClassName?: string;
  legal: Dictionary["legal"];
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-page pt-16 pb-inset-bottom">
      <main className="flex flex-1 flex-col gap-10">
        <h1 className={cn("type-display", titleClassName)}>{title}</h1>
        {children}
      </main>
      <PublicFooter t={legal} locale={locale} />
    </div>
  );
}
