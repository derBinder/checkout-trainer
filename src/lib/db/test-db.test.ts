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

// Von der obersten Ebene: bleibt für alle Tests der Datei offen.
const shared = await createTestDb();
let fromPreviousTest: Db | undefined;
let lateWrite: Promise<unknown> | undefined;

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

  it("lässt einen Test eine Schreibung über sein Ende hinaus anstoßen", async () => {
    const db = await createTestDb();
    // Eine laufende Schreibung zum Testende wird noch abgewartet, eine spätere scheitert.
    void db.insert(user).values(someone("pending"));
    lateWrite = new Promise((resolve) => setTimeout(resolve, 20)).then(() => db.insert(user).values(someone("late")));
    // Erst der nächste Test prüft den Fehler; bis dahin gilt er nicht als unbehandelt.
    lateWrite.catch(() => {});
  });

  it("lässt eine Schreibung nach dem Ende ihres Tests in keiner Datenbank ankommen", async () => {
    expect(lateWrite).toBeDefined();
    const all = await Promise.all([createTestDb(), createTestDb(), createTestDb()]);
    await expect(lateWrite).rejects.toMatchObject({ cause: { message: "PGlite is closed" } });
    for (const db of all) expect(await db.select().from(user)).toEqual([]);
  });
});
