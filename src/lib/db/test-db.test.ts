import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import type { Db } from "./index";
import { user } from "./schema";
import { createTestDb } from "./test-db";

async function tableOf(db: Db, name: string): Promise<string | null> {
  // Db ist treiberneutral, execute() liefert deshalb unknown; hier läuft immer PGlite.
  const result = (await db.execute(sql`select to_regclass(${name})::text as t`)) as {
    rows: { t: string | null }[];
  };
  return result.rows[0].t;
}

const someone = (id: string) => ({ id, name: id, email: `${id}@x.test`, status: "active" as const });

// Spalten, Vorgaben, Constraints und Zeilenschutz der Tabellen und die Einstellungen der Sequenzen.
async function schemaOf(db: Db): Promise<unknown[]> {
  const result = (await db.execute(sql`
    select c.relname, c.relrowsecurity, a.attname, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull,
      pg_get_expr(d.adbin, d.adrelid) as def,
      (select string_agg(pg_get_constraintdef(co.oid), ', ' order by co.conname)
       from pg_constraint co where co.conrelid = c.oid) as constraints
    from pg_class c
    join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    order by c.relname, a.attnum`)) as { rows: unknown[] };
  const sequences = (await db.execute(sql`
    select seqrelid::regclass::text as name, seqstart, seqincrement, seqmin, seqmax, seqcycle
    from pg_sequence order by 1`)) as { rows: unknown[] };
  return [...result.rows, ...sequences.rows];
}

// Von der obersten Ebene: bleibt für alle Tests der Datei offen.
const shared = await createTestDb();
let fromPreviousTest: Db | undefined;
let endedDb: Db | undefined;

afterEach(async () => {
  // Läuft vor der Freigabe durch test-db.ts: Die Datenbank des Tests ist noch offen.
  if (fromPreviousTest) expect(await tableOf(fromPreviousTest, '"user"')).toBe('"user"');
});

describe("createTestDb", () => {
  it("liefert migrierte Datenbanken, die sich gegenseitig nicht sehen", async () => {
    const first = await createTestDb();
    const second = await createTestDb();
    await first.execute(sql`create table probe (x int)`);
    await first.insert(user).values(someone("u1"));
    const third = await createTestDb();

    expect(await tableOf(first, "probe")).toBe("probe");
    expect(await tableOf(second, "probe")).toBeNull();
    expect(await tableOf(third, "probe")).toBeNull();
    expect(await tableOf(third, '"user"')).toBe('"user"');
    expect(await second.select().from(user)).toEqual([]);
    // Bleibt für den dritten Test: ohne eigene Tabelle kommt die Datenbank wieder in den Vorrat.
    await second.insert(user).values(someone("u2"));
    fromPreviousTest = first;
  });

  it("sperrt Datenbanken aus einem Test nach dessen Ende, die der Datei erst danach", async () => {
    // Ohne den ersten Test (etwa mit -t) gäbe es nichts zu prüfen.
    expect(fromPreviousTest).toBeDefined();
    await expect(tableOf(fromPreviousTest!, '"user"')).rejects.toMatchObject({
      cause: { message: "PGlite is closed" },
    });
    fromPreviousTest = undefined;
    expect(await tableOf(shared, '"user"')).toBe('"user"');
  });

  it("gibt dem nächsten Test eine leere Datenbank ohne die Tabellen eines früheren Tests", async () => {
    // Die Datenbanken des ersten Tests sind wieder frei, mindestens eine kommt hier erneut an die Reihe.
    const all = await Promise.all([createTestDb(), createTestDb(), createTestDb()]);
    for (const db of all) {
      expect(await tableOf(db, "probe")).toBeNull();
      expect(await db.select().from(user)).toEqual([]);
    }
  });

  it("ändert Spalten, Vorgaben, Constraints, Zeilenschutz und Sequenzen", async () => {
    const changes = [
      sql`alter table "user" alter column name drop not null`,
      sql`alter table "user" alter column status set default 'blocked'`,
      sql`alter table "user" add constraint probe_check check (length(name) > 1)`,
      sql`alter table "user" enable row level security`,
      sql`alter table "user" alter column name type varchar(500)`,
      sql`alter sequence review_log_id_seq increment by 10`,
      sql`alter sequence review_log_id_seq start with 100`,
    ];
    for (const change of changes) await (await createTestDb()).execute(change);
  });

  it("gibt dem nächsten Test keine Datenbank mit geändertem Schema", async () => {
    const expected = await schemaOf(shared);
    const all = await Promise.all(Array.from({ length: 5 }, () => createTestDb()));
    for (const db of all) expect(await schemaOf(db)).toEqual(expected);
  });

  it("behält den Zugang zu einer Datenbank über das Testende hinaus", async () => {
    endedDb = await createTestDb();
  });

  it("lässt eine Schreibung nach dem Ende ihres Tests in keiner Datenbank ankommen", async () => {
    expect(endedDb).toBeDefined();
    const all = await Promise.all([createTestDb(), createTestDb(), createTestDb()]);
    await expect(endedDb!.insert(user).values(someone("late"))).rejects.toMatchObject({
      cause: { message: "PGlite is closed" },
    });
    for (const db of all) expect(await db.select().from(user)).toEqual([]);
  });
});
