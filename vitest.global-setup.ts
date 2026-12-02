import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    pgliteTemplate: string;
  }
}

// Start (initdb) und Migrationen kosten je Datenbank über eine halbe Sekunde. Sie laufen deshalb einmal je
// Testlauf, und createTestDb() lädt das Ergebnis aus dieser Datei (src/lib/db/test-db.ts).
// shortcut: Im Watch-Modus kommt eine neue Migration erst nach einem Neustart von Vitest an.
export default async function setup(project: TestProject) {
  const dir = await mkdtemp(join(tmpdir(), "checkout-trainer-pglite-"));
  const file = join(dir, "template.tar");
  const client = new PGlite();
  await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" });
  await writeFile(file, new Uint8Array(await (await client.dumpDataDir("none")).arrayBuffer()));
  await client.close();
  project.provide("pgliteTemplate", file);
  return () => rm(dir, { recursive: true, force: true });
}
