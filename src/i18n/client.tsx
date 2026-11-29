"use client";

/**
 * Sprache und Wörterbuch in Client-Komponenten. Das Sprach-Layout wählt mit der
 * Sprache aus der URL den Provider aus providers/, der nur sein Wörterbuch lädt.
 * Die Wörterbücher enthalten Funktionen und lassen sich deshalb nicht vom Server
 * als Props reichen.
 */

import { useCallback, useContext } from "react";
import { I18nContext, type I18nValue } from "./context";
import type { Dictionary } from "./dictionaries/de";
import { DEFAULT_LOCALE, type Locale } from "./locales";
import { localePath, splitLocale, type Route } from "./paths";

// Nur für Tests: lädt beide Wörterbücher. Ohne Nutzer in der App verwirft ihn der Build.
export { I18nProvider } from "./i18n-provider";

function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (value === null) throw new Error("useLocale() braucht einen I18nProvider.");
  return value;
}

export function useLocale(): Locale {
  return useI18n().locale;
}

export function useDictionary(): Dictionary {
  return useI18n().dictionary;
}

/** Pfad einer Seite in der Sprache der aktuellen Seite. */
export function useLocalePath(): (route: Route) => string {
  const locale = useLocale();
  return useCallback((route: Route) => localePath(locale, route), [locale]);
}

/**
 * Sprache aus der Adresse des Fensters, für global-error.tsx: Die Seite ersetzt das
 * Root-Layout und liegt damit außerhalb des Providers. Ohne Sprache im Pfad (oder
 * ohne Fenster, beim Rendern auf dem Server) gilt die Vorgabe.
 */
export function localeFromLocation(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  return splitLocale(window.location.pathname).locale ?? DEFAULT_LOCALE;
}
