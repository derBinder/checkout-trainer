import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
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

/** Alle Quelldateien unter src ohne Tests, relativ zu src. */
function sourceFiles(dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(SRC, path)] : [];
  });
}

/** Lädt die Datei Code, der beide Wörterbücher in den Browser bringt? */
function loadsBothDictionaries(file: string): boolean {
  const source = readFileSync(join(SRC, file), "utf8");
  const usesTestProvider = /\bI18nProvider\b/.test(source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));
  const clientDictionaries =
    /^["']use client["']/.test(source) &&
    valueImports(file).some((m) => /(^|\/)dictionaries(\/index)?$/.test(m) || m === "./dictionaries");
  return usesTestProvider || clientDictionaries;
}

describe("Wörterbücher im Browser", () => {
  it("kein Code der App nutzt I18nProvider oder beide Wörterbücher im Client", () => {
    // client.tsx reicht I18nProvider nur für Tests weiter, i18n-provider.tsx ist er selbst.
    const allowed = ["i18n/client.tsx", "i18n/i18n-provider.tsx"];
    expect(sourceFiles().filter((file) => !allowed.includes(file) && loadsBothDictionaries(file))).toEqual([]);
  });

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
