import Link from "next/link";
import { LanguageSwitch } from "@/components/language/language-switch";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { localePath, ROUTES } from "@/i18n/paths";

/** Fuß der öffentlichen Seiten: Rechtsseiten links, Sprachwahl rechts. Nur die Sprachwahl ist eine Client-Insel. */
export function PublicFooter({ t, locale }: { t: Dictionary["legal"]; locale: Locale }) {
  return (
    <footer className="flex items-center justify-between gap-6 pt-16 text-sm font-medium text-muted-foreground">
      <div className="flex gap-6">
        <Link href={localePath(locale, ROUTES.imprint)} className="py-2 hover:text-foreground">
          {t.imprint}
        </Link>
        <Link href={localePath(locale, ROUTES.privacy)} className="py-2 hover:text-foreground">
          {t.privacy}
        </Link>
      </div>
      <LanguageSwitch variant="compact" />
    </footer>
  );
}
