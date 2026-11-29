"use client";

/**
 * Sprache und Wörterbuch der Seite als ein Context. Ohne Wörterbuch-Import: Den
 * Wert legen die Provider je Sprache in providers/ hinein, so lädt jede Seite
 * nur ihre Sprache.
 */

import { createContext, type ReactNode } from "react";
import type { Dictionary } from "./dictionaries/de";
import type { Locale } from "./locales";

export type I18nValue = { locale: Locale; dictionary: Dictionary };

export const I18nContext = createContext<I18nValue | null>(null);

export function LocaleProvider({ value, children }: { value: I18nValue; children: ReactNode }) {
  return <I18nContext value={value}>{children}</I18nContext>;
}
