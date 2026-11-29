import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Wächter für die Bündel im Browser: Jede Seite lädt genau ein Wörterbuch. Der
 * Beleg ist der Build; dieser Test fängt die Importe ab, die das sicher brechen.
 */

const SRC = join(import.meta.dirname, "..");

/** Module, die ein Import mit Wert lädt (`import type` zählt nicht). */
function valueImports(file: string): string[] {
  const source = readFileSync(join(SRC, file), "utf8");
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm)].map((m) => m[1]);
}

describe("Wörterbücher im Browser", () => {
  it("der Provider jeder Sprache lädt nur das eigene Wörterbuch", () => {
    expect(valueImports("i18n/providers/de.tsx").filter((m) => m.includes("dictionaries"))).toEqual([
      "../dictionaries/de",
    ]);
    expect(valueImports("i18n/providers/en.tsx").filter((m) => m.includes("dictionaries"))).toEqual([
      "../dictionaries/en",
    ]);
  });

  it("die Hooks und das Layout laden kein Wörterbuch", () => {
    for (const file of ["i18n/context.tsx", "i18n/locale-provider.tsx", "app/[lang]/layout.tsx"]) {
      expect(valueImports(file).filter((m) => m.includes("dictionaries"))).toEqual([]);
    }
    // I18nProvider (beide Sprachen, für Tests) nur als Re-Export, den der Build verwirft.
    expect(valueImports("i18n/client.tsx").filter((m) => m.includes("dictionaries") || m === "./i18n-provider")).toEqual([
      "./i18n-provider",
    ]);
  });

  it("die globale Fehlerseite lädt nur die Fehlertexte", () => {
    expect(valueImports("app/global-error.tsx").filter((m) => m.includes("dictionaries"))).toEqual([
      "@/i18n/dictionaries/errors-de",
      "@/i18n/dictionaries/errors-en",
    ]);
  });
});
