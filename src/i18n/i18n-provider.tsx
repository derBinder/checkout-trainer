"use client";

import { useMemo, type ReactNode } from "react";
import { LocaleProvider } from "./context";
import { DICTIONARIES } from "./dictionaries";
import type { Locale } from "./locales";

/**
 * Provider mit beiden Wörterbüchern, für Tests. Die App nutzt ihn nicht: Das
 * Sprach-Layout wählt einen Provider aus providers/, der nur seine Sprache lädt.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo(() => ({ locale, dictionary: DICTIONARIES[locale] }), [locale]);
  return <LocaleProvider value={value}>{children}</LocaleProvider>;
}
