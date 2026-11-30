import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * Schutz für das Client-Bundle: Kein "use client"-Modul darf `@/lib/cards` oder die Kartendatei erreichen, auch nicht über
 * Umwege. Sonst landen alle Karten (`cards.generated.json`) im Browser und im Gerüst. `server-only` geht
 * in `cards.ts` nicht, weil `scripts/check-concurrency.ts` die Datei per tsx lädt.
 */

const SRC = resolve(__dirname);
const FORBIDDEN = new Set([join(SRC, "lib/cards.ts"), join(SRC, "data/cards.generated.json")]);
const EXTENSIONS = [".ts", ".tsx", "/index.ts", "/index.tsx"];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

function parse(source: string): ts.SourceFile {
  return ts.createSourceFile("module.tsx", source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
}

/** Direktive am Modulanfang, etwa "use client"; Kommentare davor zählen nicht. */
function hasDirective(source: string, directive: "use client" | "use server"): boolean {
  for (const statement of parse(source).statements) {
    if (!ts.isExpressionStatement(statement) || !ts.isStringLiteral(statement.expression)) return false;
    if (statement.expression.text === directive) return true;
  }
  return false;
}

/** Pfade der Importe, die zur Laufzeit bleiben; `import type` und `export type` fallen weg. */
function valueImports(source: string): string[] {
  const specs: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly && ts.isStringLiteral(node.moduleSpecifier)) {
      specs.push(node.moduleSpecifier.text);
    } else if (
      ts.isExportDeclaration(node) &&
      !node.isTypeOnly &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specs.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specs.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(source));
  return specs;
}

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = join(SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(from), spec);
  else return null;
  if (/\.(tsx?|json)$/.test(base) && existsSync(base)) return base;
  return EXTENSIONS.map((ext) => base + ext).find((path) => existsSync(path)) ?? null;
}

/** Erster Importweg von `start` nach FORBIDDEN, oder null. */
function pathToForbidden(start: string): string[] | null {
  const seen = new Set<string>();
  const walk = (file: string, trail: string[]): string[] | null => {
    if (FORBIDDEN.has(file)) return trail;
    if (seen.has(file) || file.endsWith(".json")) return null;
    seen.add(file);
    const source = readFileSync(file, "utf8");
    // Server Actions erreicht der Client nur als Referenz, ihr Code bleibt auf dem Server.
    if (trail.length > 1 && hasDirective(source, "use server")) return null;
    for (const spec of valueImports(source)) {
      const next = resolveImport(file, spec);
      if (next === null) continue;
      const found = walk(next, [...trail, relative(SRC, next)]);
      if (found) return found;
    }
    return null;
  };
  return walk(start, [relative(SRC, start)]);
}

describe("Client-Grenze", () => {
  it("erkennt Werte-Importe und überspringt reine Typ-Importe", () => {
    const source = [
      'import type { Level } from "@/lib/stats";',
      'import { MAX_REST, type Route } from "@/lib/darts/checkouts";',
      'export { cn } from "./utils";',
      'export type { Card } from "@/lib/darts/cards";',
      'import "./side-effect.css";',
      'const lazy = import("./lazy");',
    ].join("\n");
    expect(valueImports(source)).toEqual(["@/lib/darts/checkouts", "./utils", "./side-effect.css", "./lazy"]);
  });

  it("liest auch Module ohne Semikolons und mehrzeilige Importe", () => {
    const source = [
      "export type Props = { a: string }",
      'export { CARDS } from "@/lib/cards"',
      "import {",
      "  type Level,",
      "  levelOf,",
      '} from "@/lib/stats"',
    ].join("\n");
    expect(valueImports(source)).toEqual(["@/lib/cards", "@/lib/stats"]);
  });

  it("verbietet auch die Kartendatei selbst", () => {
    const json = resolveImport(join(SRC, "components/x.tsx"), "@/data/cards.generated.json");
    expect(json === null ? false : FORBIDDEN.has(json)).toBe(true);
  });

  it("findet einen Weg über mehrere Module", () => {
    expect(pathToForbidden(join(SRC, "lib/stats.ts"))).toEqual(["lib/stats.ts", "lib/cards.ts"]);
  });

  const clientModules = sourceFiles(SRC).filter((file) => hasDirective(readFileSync(file, "utf8"), "use client"));

  it("findet die Client-Module", () => {
    expect(clientModules.length).toBeGreaterThan(10);
  });

  it.each(clientModules.map((file) => [relative(SRC, file), file]))("%s erreicht @/lib/cards nicht", (_, file) => {
    expect(pathToForbidden(file)).toBeNull();
  });
});
