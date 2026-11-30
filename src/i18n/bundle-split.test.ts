import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Wächter für die Bündel im Browser: Jede Seite lädt genau ein Wörterbuch. Der
 * Beleg ist der Build; dieser Test fängt die Importe ab, die das sicher brechen.
 */

const SRC = join(import.meta.dirname, "..");

/** Module, die ein Import mit Wert lädt. `import type` und `{ type A, type B }` zählen nicht. */
function valueImports(file: string): string[] {
  const source = readFileSync(join(SRC, file), "utf8");
  return [...source.matchAll(/^(?:import|export)\s+([^;]*?)\s*from\s+"([^"]+)"/gm)]
    .filter(([, clause]) => !/^type\b/.test(clause) && !/^\{(?:\s*type\s+[^,}]+,?)+\s*\}$/.test(clause))
    .map(([, , specifier]) => specifier);
}

/** Alle Quelldateien unter src ohne Tests, relativ zu src. */
function sourceFiles(dir = SRC): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(SRC, path)] : [];
  });
}

/** Direktive wie `"use client"` als erste Anweisung, auch nach Kommentaren. */
function hasDirective(source: string, directive: string): boolean {
  return new RegExp(String.raw`^(?:\s|/\*[\s\S]*?\*/|//[^\n]*\n)*["']${directive}["']`).test(source);
}

export function isClientFile(source: string): boolean {
  return hasDirective(source, "use client");
}

/** Server Actions: Der Client bekommt nur einen Verweis, ihre Importe bleiben auf dem Server. */
function isServerActions(file: string): boolean {
  return hasDirective(readFileSync(join(SRC, file), "utf8"), "use server");
}

/** Datei unter src zu einem Import aus `file`; `null` für Pakete. */
function resolveImport(file: string, specifier: string): string | null {
  const base = specifier.startsWith("@/")
    ? specifier.slice(2)
    : specifier.startsWith(".")
      ? join(dirname(file), specifier)
      : null;
  if (base === null) return null;
  const candidates = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")];
  return candidates.find((c) => existsSync(join(SRC, c)) && statSync(join(SRC, c)).isFile()) ?? null;
}

// Nur für Tests: client.tsx reicht I18nProvider weiter, der Build verwirft ihn.
const TEST_PROVIDER = "i18n/i18n-provider.tsx";

/** Alle Dateien, die ein Client-Modul mit Wert importiert, auch über Zwischendateien ohne "use client". */
function clientGraph(): Set<string> {
  const files = sourceFiles();
  const reached = new Set(files.filter((f) => isClientFile(readFileSync(join(SRC, f), "utf8"))));
  const queue = [...reached];
  while (queue.length > 0) {
    const file = queue.pop()!;
    for (const specifier of valueImports(file)) {
      const target = resolveImport(file, specifier);
      // Den Test-Provider nicht weiterverfolgen: Er lädt beide Sprachen mit Absicht.
      if (target === null || target === TEST_PROVIDER || reached.has(target) || isServerActions(target)) continue;
      reached.add(target);
      queue.push(target);
    }
  }
  return reached;
}

/** Bringt diese Datei beide Sprachen mit: das Wörterbuch-Verzeichnis oder de und en einzeln? */
export function importsBothDictionaries(modules: string[]): boolean {
  const index = modules.some((m) => /(^|\/)dictionaries(\/index)?$/.test(m));
  const de = modules.some((m) => /(^|\/)dictionaries\/de$/.test(m));
  const en = modules.some((m) => /(^|\/)dictionaries\/en$/.test(m));
  return index || (de && en);
}

describe("Wörterbücher im Browser", () => {
  it("kein Code der App nutzt I18nProvider", () => {
    // client.tsx reicht ihn nur für Tests weiter, i18n-provider.tsx ist er selbst.
    const allowed = ["i18n/client.tsx", TEST_PROVIDER];
    const uses = (file: string) =>
      /\bI18nProvider\b/.test(readFileSync(join(SRC, file), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));
    expect(sourceFiles().filter((file) => !allowed.includes(file) && uses(file))).toEqual([]);
  });

  it("kein Modul im Client lädt beide Wörterbücher", () => {
    const graph = clientGraph();
    expect(graph.has("components/app-nav.tsx")).toBe(true);
    expect([...graph].filter((file) => file !== TEST_PROVIDER && importsBothDictionaries(valueImports(file)))).toEqual(
      [],
    );
  });

  it("erkennt Client-Dateien und beide Sprachen", () => {
    expect(isClientFile('/** Kommentar */\n// Zeile\n"use client";\nimport x from "y";')).toBe(true);
    expect(isClientFile('import x from "y";\n"use client";')).toBe(false);
    expect(isClientFile('"use server";')).toBe(false);
    expect(importsBothDictionaries(["@/i18n/dictionaries"])).toBe(true);
    expect(importsBothDictionaries(["../dictionaries/de", "../dictionaries/en"])).toBe(true);
    expect(importsBothDictionaries(["../dictionaries/de", "@/i18n/dictionaries/errors-en"])).toBe(false);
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
    expect(
      valueImports("i18n/client.tsx").filter((m) => m.includes("dictionaries") || m === "./i18n-provider"),
    ).toEqual(["./i18n-provider"]);
  });

  it("die globale Fehlerseite lädt nur die Fehlertexte", () => {
    expect(valueImports("app/global-error.tsx").filter((m) => m.includes("dictionaries"))).toEqual([
      "@/i18n/dictionaries/errors-de",
      "@/i18n/dictionaries/errors-en",
    ]);
  });
});
