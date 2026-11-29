import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { practiceDay, reviewLog, user } from "./schema";
import { createTestDb } from "./test-db";

// Die Testdatenbank wird leer migriert. Die Nachfüllung läuft hier deshalb noch einmal auf Bestandsdaten.
const BACKFILL = readFileSync("drizzle/0006_backfill_streak_days.sql", "utf8");

describe("migration 0006: streak days from review_log", () => {
  it("adds each Berlin day with a review once per user and keeps existing days", async () => {
    const db = await createTestDb();
    await db.insert(user).values([
      { id: "u1", name: "u1", email: "u1@x.test", status: "active" },
      { id: "u2", name: "u2", email: "u2@x.test", status: "active" },
    ]);
    const log = (userId: string, iso: string) => ({ userId, cardId: "r-2", rating: 3, reviewedAt: new Date(iso) });
    await db.insert(reviewLog).values([
      // 00:30 in Berlin im Winter (UTC+1) und im Sommer (UTC+2): schon der nächste Berliner Tag.
      log("u1", "2026-01-14T23:30:00Z"),
      log("u1", "2026-07-01T22:30:00Z"),
      // Zwei Bewertungen am selben Berliner Tag zählen einmal.
      log("u1", "2026-07-02T08:00:00Z"),
      // 23:30 in Berlin im Sommer: noch derselbe Tag.
      log("u1", "2026-07-02T21:30:00Z"),
      log("u2", "2026-03-03T12:00:00Z"),
    ]);
    await db.insert(practiceDay).values([
      { userId: "u1", day: "2026-01-15" },
      { userId: "u2", day: "2026-11-11" },
    ]);

    // Zweimal: Die Migration darf auf schon gefüllten Tagen nicht scheitern.
    await db.execute(sql.raw(BACKFILL));
    await db.execute(sql.raw(BACKFILL));

    const rows = await db.select().from(practiceDay).orderBy(practiceDay.userId, practiceDay.day);
    expect(rows).toEqual([
      { userId: "u1", day: "2026-01-15" },
      { userId: "u1", day: "2026-07-02" },
      { userId: "u2", day: "2026-03-03" },
      { userId: "u2", day: "2026-11-11" },
    ]);
  });
});
