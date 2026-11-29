"use client";

import { LocaleProvider } from "../context";
import { de } from "../dictionaries/de";

const VALUE = { locale: "de", dictionary: de } as const;

/** Deutsche Seiten: Das Sprach-Layout wählt diesen Provider, das Bündel enthält nur Deutsch. */
export function DeProvider({ children }: { children: React.ReactNode }) {
  return <LocaleProvider value={VALUE}>{children}</LocaleProvider>;
}
