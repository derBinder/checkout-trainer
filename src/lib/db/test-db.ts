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

// Das Schema außerhalb der Systemschemata: Objekte, Spalten mit Typ, NOT NULL und Vorgabe, Constraints,
// Zeilenschutz, Sequenzen, Typen, Funktionen, Trigger, Richtlinien und Einstellungen je Datenbank oder Rolle.
// Weicht es von der frischen Vorlage ab, hat ein Test das Schema geändert, und die Datenbank wird nicht
// wiederverwendet.
const SHAPE = `
  with ns as (select oid from pg_namespace where nspname not in ('pg_catalog', 'information_schema', 'pg_toast'))
  select concat_ws(';',
    (select string_agg(x, ',' order by x) from (
      select format('%s/%s/%s', c.oid::regclass, c.relkind, c.relrowsecurity) as x
      from pg_class c where c.relnamespace in (select oid from ns)) s),
    (select string_agg(x, ',' order by x) from (
      select format('%s/%s/%s/%s/%s', a.attrelid::regclass, a.attname, format_type(a.atttypid, a.atttypmod),
        a.attnotnull, pg_get_expr(d.adbin, d.adrelid)) as x
      from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where c.relnamespace in (select oid from ns) and a.attnum > 0 and not a.attisdropped) s),
    (select string_agg(x, ',' order by x) from (
      select format('%s/%s/%s', co.conrelid::regclass, co.conname, pg_get_constraintdef(co.oid)) as x
      from pg_constraint co where co.connamespace in (select oid from ns)) s),
    (select string_agg(x, ',' order by x) from (
      select format('%s/%s/%s/%s/%s/%s', seqrelid::regclass, seqstart, seqincrement, seqmin, seqmax, seqcycle) as x
      from pg_sequence) s),
    (select count(*) from pg_type where typnamespace in (select oid from ns)),
    (select count(*) from pg_proc where pronamespace in (select oid from ns)),
    (select count(*) from pg_trigger where not tgisinternal),
    (select count(*) from pg_policy),
    (select count(*) from pg_db_role_setting)
  ) as shape`;
const shapeOf = async (client: PGlite) => (await client.query<{ shape: string }>(SHAPE)).rows[0].shape;
let freshShape: Promise<string> | undefined;

async function fresh(): Promise<PGlite> {
  const path = inject("pgliteTemplate");
  if (!path) throw new Error("No PGlite template: vitest.config.ts must list vitest.global-setup.ts in globalSetup.");
  template ??= readFile(path).then((bytes) => new Blob([bytes]));
  const client = new PGlite({ loadDataDir: await template });
  freshShape ??= shapeOf(client);
  await freshShape;
  return client;
}

// Der Test sieht die Datenbank nur über diesen Zugang. Nach dem Testende sperrt end() den Zugang, damit eine
// verspätete Schreibung nicht in der Datenbank des nächsten Tests landet. Das Warten auf laufende Abfragen ist
// eine Absicherung: Heute reiht PGlite sie ohnehin vor dem Leeren ein, kein Test kann den Unterschied sehen.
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
