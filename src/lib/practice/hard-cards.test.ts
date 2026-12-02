import { beforeEach, describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/i18n/dictionaries";
import type { Db } from "@/lib/db";
import { reviewLog, user } from "@/lib/db/schema";
import { createTestDb } from "@/lib/db/test-db";
import { HARD_DAYS, hardSince, loadHardCardIds } from "./hard-cards";

describe("hardSince", () => {
  it("umfasst heute und die 29 Berliner Tage davor", () => {
    expect(HARD_DAYS).toBe(30);
    expect(hardSince(new Date("2026-12-02T10:00:00Z"))).toEqual(new Date("2026-11-03T00:00:00+01:00"));
  });

  it("zählt über die Zeitumstellung in Berliner Tagen", () => {
    expect(hardSince(new Date("2026-04-15T10:00:00Z"))).toEqual(new Date("2026-03-17T00:00:00+01:00"));
  });

  it("nimmt kurz nach Mitternacht schon den neuen Tag", () => {
    // 00:30 am 2. Dezember in Berlin
    expect(hardSince(new Date("2026-12-01T23:30:00Z"))).toEqual(new Date("2026-11-03T00:00:00+01:00"));
  });

  it("nennt im Hinweis des Schalters dieselbe Zahl an Tagen", () => {
    expect(DICTIONARIES.de.practice.hardHint(2)).toContain(`letzte ${HARD_DAYS} Tage`);
    expect(DICTIONARIES.en.practice.hardHint(2)).toContain(`last ${HARD_DAYS} days`);
  });
});

describe("loadHardCardIds", () => {
  const now = new Date("2026-12-02T10:00:00Z");
  const since = new Date("2026-11-03T00:00:00+01:00");
  let db: Db;

  beforeEach(async () => {
    db = await createTestDb();
    await db.insert(user).values([
      { id: "u1", name: "u1", email: "u1@x.test", status: "active" },
      { id: "u2", name: "u2", email: "u2@x.test", status: "active" },
    ]);
    await db.insert(reviewLog).values([
      { userId: "u1", cardId: "r-60", rating: 1, reviewedAt: since },
      { userId: "u1", cardId: "r-61", rating: 1, reviewedAt: new Date(since.getTime() - 1000) },
      { userId: "u1", cardId: "r-62", rating: 2, reviewedAt: now },
      { userId: "u1", cardId: "r-63", rating: 1, reviewedAt: now },
      { userId: "u1", cardId: "r-63", rating: 1, reviewedAt: since },
      { userId: "u2", cardId: "r-64", rating: 1, reviewedAt: now },
    ]);
  });

  it("liefert je Karte einmal, was das Konto seit dem Stichtag mit „Nochmal“ bewertet hat", async () => {
    expect(await loadHardCardIds(db, "u1", now)).toEqual(new Set(["r-60", "r-63"]));
  });

  it("kennt die Bewertungen anderer Konten nicht", async () => {
    expect(await loadHardCardIds(db, "u2", now)).toEqual(new Set(["r-64"]));
    expect(await loadHardCardIds(db, "u3", now)).toEqual(new Set());
  });
});
