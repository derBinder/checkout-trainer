import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, inject, onTestFinished, TestRunner } from "vitest";
import type { Db } from "./index";
import * as schema from "./schema";

// Die migrierte Vorlage entsteht einmal je Testlauf (vitest.global-setup.ts), jede neue Datenbank lädt sie.
let template: Promise<Blob> | undefined;

// Datenbanken aus beendeten Tests, geleert für den nächsten Test. Leeren dauert wenige Millisekunden,
// eine neue PGlite-Instanz rund 100.
const idle: PGlite[] = [];
// Datenbanken von der obersten Ebene der Testdatei (eine für alle Tests) schließen erst nach der Datei.
// afterAll hängt an der Testdatei, die dieses Modul importiert.
const perFile: PGlite[] = [];
afterAll(async () => {
  await Promise.all([...perFile.splice(0), ...idle.splice(0)].map((client) => client.close()));
});

// Alle Objekte außerhalb der Systemschemata, mit Spaltenzahl. Weicht das von der frischen Vorlage ab, hat ein
// Test Tabellen, Typen oder Funktionen angelegt oder geändert, und die Datenbank wird nicht wiederverwendet.
const SHAPE = `
  select concat_ws(';',
    (select string_agg(format('%s.%s/%s/%s', n.nspname, c.relname, c.relkind,
        (select count(*) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped)),
      ',' order by n.nspname, c.relname)
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')),
    (select count(*) from pg_type t join pg_namespace n on n.oid = t.typnamespace
     where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')),
    (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname not in ('pg_catalog', 'information_schema'))
  ) as shape`;
const shapeOf = async (client: PGlite) => (await client.query<{ shape: string }>(SHAPE)).rows[0].shape;
let freshShape: Promise<string> | undefined;

async function fresh(): Promise<PGlite> {
  template ??= readFile(inject("pgliteTemplate")).then((bytes) => new Blob([bytes]));
  const client = new PGlite({ loadDataDir: await template });
  freshShape ??= shapeOf(client);
  await freshShape;
  return client;
}

// Der Test sieht die Datenbank nur über diesen Zugang. Nach dem Testende wartet end() auf laufende Abfragen
// und sperrt den Zugang, damit eine verspätete Schreibung nicht in der Datenbank des nächsten Tests landet.
function guard(client: PGlite) {
  const running = new Set<Promise<unknown>>();
  let ended = false;
  const access = new Proxy(client, {
    get(target, key) {
      const value: unknown = Reflect.get(target, key, target);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        // Dieselbe Meldung wie bei einer geschlossenen Instanz.
        if (ended) throw new Error("PGlite is closed");
        const result: unknown = value.apply(target, args);
        if (result instanceof Promise) {
          running.add(result);
          const done = () => running.delete(result);
          result.then(done, done);
        }
        return result;
      };
    },
  });
  const end = async () => {
    ended = true;
    await Promise.allSettled(running);
  };
  return { access, end };
}

async function release(client: PGlite): Promise<void> {
  try {
    // Eine offene Transaktion lässt discard scheitern, dann wird die Datenbank geschlossen.
    if ((await shapeOf(client)) === (await freshShape)) {
      await client.exec("discard all");
      const { rows } = await client.query<{ t: string }>(
        "select format('%I.%I', schemaname, tablename) as t from pg_tables where schemaname = 'public'",
      );
      await client.exec(`truncate ${rows.map((row) => row.t).join(", ")} restart identity cascade`);
      idle.push(client);
      return;
    }
  } catch {}
  await client.close();
}

/** Leere Datenbank mit allen Migrationen, eine eigene pro Aufruf. */
export async function createTestDb(): Promise<Db> {
  const client = idle.pop() ?? (await fresh());
  // Aus einem Test oder beforeEach: nach dem Test leeren und freigeben, erst nach dessen afterEach.
  if (TestRunner.getCurrentTest()) {
    const { access, end } = guard(client);
    onTestFinished(async () => {
      await end();
      await release(client);
    });
    return drizzle({ client: access, schema });
  }
  perFile.push(client);
  return drizzle({ client, schema });
}
