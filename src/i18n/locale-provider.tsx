"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { Locale } from "./locales";

// Dynamisch, damit jede Sprache ein eigenes Bündel bekommt. Statisch aus dem
// Server-Layout importiert, legt der Build beide Provider in einen Chunk; ein
// dynamischer Import aus einer Server-Komponente teilt laut Next-Doku nicht auf.
// Beim Rendern auf dem Server ist der Provider geladen, das Gerüst bleibt vollständig.
// Die Hydrierung wartet auf den Chunk. Next lädt ihn per Preload mit niedriger
// Priorität vor, so wie die async-Skripte der Seite: Er kommt parallel, nicht danach.
// Gemessen am 29.11.2026 (/de/sign-in, Slow 4G, CPU 4x): hydriert nach 3,4 s statt 3,48 s.
const PROVIDERS: Record<Locale, React.ComponentType<{ children: ReactNode }>> = {
  de: dynamic(() => import("./providers/de").then((m) => m.DeProvider)),
  en: dynamic(() => import("./providers/en").then((m) => m.EnProvider)),
};

/** Sprache und Wörterbuch für die Seite; das Sprach-Layout reicht die Sprache aus der URL. */
export function LocaleProviderFor({ locale, children }: { locale: Locale; children: ReactNode }) {
  const Provider = PROVIDERS[locale];
  return <Provider>{children}</Provider>;
}
