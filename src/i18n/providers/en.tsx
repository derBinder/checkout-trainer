"use client";

import { LocaleProvider } from "../context";
import { en } from "../dictionaries/en";

const VALUE = { locale: "en", dictionary: en } as const;

/** Englische Seiten: Das Sprach-Layout wählt diesen Provider, das Bündel enthält nur Englisch. */
export function EnProvider({ children }: { children: React.ReactNode }) {
  return <LocaleProvider value={VALUE}>{children}</LocaleProvider>;
}
