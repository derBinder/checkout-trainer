import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { cardOrderFor } from "@/lib/cards";
import type { Db } from "@/lib/db";
import { cardState, user, type UserStatus } from "@/lib/db/schema";
import { createTestDb } from "@/lib/db/test-db";
import { NO_EXTRA_CARDS } from "@/lib/extra-cards";
import { applyReview, loadQueue } from "@/lib/review/queries";
import { grantExtraNewCards } from "./grant-extra-cards";
import { EXTRA_REVIEW_STEP, grantExtraReviews } from "./grant-extra-reviews";

const CARD_ORDER = cardOrderFor(NO_EXTRA_CARDS);
const now = new Date("2026-11-11T10:00:00Z");
const past = new Date("2026-10-01T10:00:00Z");
let db: Db;

async function addUser(status: UserStatus = "active", newPerDay = 0) {
  await db.insert(user).values({ id: "u1", name: "u1", email: "u1@x.test", status, newPerDay });
  return { id: "u1", newPerDay };
}

/** `n` Karten, lange vor heute eingeführt und seit Wochen fällig. */
async function seedDue(n: number) {
  await db.insert(cardState).values(
    CARD_ORDER.slice(0, n).map((cardId) => ({
      userId: "u1",
      cardId,
      due: past,
      stability: 5,
      difficulty: 5,
      elapsedDays: 0,
      scheduledDays: 5,
      learningSteps: 0,
      reps: 2,
      lapses: 0,
      state: 2,
      lastReview: past,
      introducedAt: past,
    })),
  );
}

async function finishQueue(u: { id: string; newPerDay: number }) {
  const q = await loadQueue(db, u, now);
  for (const cardId of q.cardIds) {
    expect(await applyReview(db, u, { cardId, rating: 3, reps: q.states[cardId].reps }, now)).toEqual({ ok: true });
  }
}

async function stored() {
  const [row] = await db
    .select({ day: user.extraReviewDay, count: user.extraReviewCount })
    .from(user)
    .where(eq(user.id, "u1"));
  return row;
}

beforeEach(async () => {
  db = await createTestDb();
});

describe("grantExtraReviews", () => {
  it("unlocks ten more reviews in steps of 10", () => {
    expect(EXTRA_REVIEW_STEP).toBe(10);
  });

  it("refuses while today's cards are still open", async () => {
    await addUser();
    await seedDue(25);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: false, reason: "not-done" });
    expect(await stored()).toEqual({ day: null, count: 0 });
  });

  it("refuses when no card is waiting", async () => {
    const u = await addUser();
    await seedDue(5);
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: false, reason: "none-waiting" });
  });

  it("grants ten more reviews for today once the limit is done and cards wait", async () => {
    const u = await addUser();
    await seedDue(35);
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: true });
    expect(await stored()).toEqual({ day: "2026-11-11", count: 10 });
    const q = await loadQueue(db, u, now);
    expect(q.dueCount).toBe(10);
    expect(q.waitingCount).toBe(5);
  });

  it("adds up on the same day", async () => {
    const u = await addUser();
    await seedDue(45);
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: true });
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: true });
    expect(await stored()).toEqual({ day: "2026-11-11", count: 20 });
  });

  it("replaces an allowance from an earlier day", async () => {
    const u = await addUser();
    await db.update(user).set({ extraReviewDay: "2026-11-10", extraReviewCount: 30 }).where(eq(user.id, "u1"));
    await seedDue(25);
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: true });
    expect(await stored()).toEqual({ day: "2026-11-11", count: 10 });
  });

  it("refuses an inactive user", async () => {
    await addUser("pending");
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: false, reason: "inactive" });
    expect(await grantExtraReviews(db, "", now)).toEqual({ ok: false, reason: "inactive" });
  });

  it("keeps new cards paused for the rest of a day with a grant, so the session brings only the reviews", async () => {
    const u = await addUser("active", 10);
    await seedDue(25);
    await finishQueue(u);
    expect(await grantExtraReviews(db, "u1", now)).toEqual({ ok: true });

    const q = await loadQueue(db, u, now);
    expect(q.dueCount).toBe(5);
    expect(q.freshCount).toBe(0);
    expect(q.newPaused).toBe(true);

    await finishQueue(u);
    const after = await loadQueue(db, u, now);
    expect(after.cardIds).toEqual([]);
    expect(after.newPaused).toBe(true);
    // Nichts wartet mehr: kein „Es warten noch Karten“, sondern „morgen geht es weiter“.
    expect(await grantExtraNewCards(db, "u1", now)).toEqual({ ok: false, reason: "cap" });

    const tomorrow = new Date(now.getTime() + 24 * 3600_000);
    const next = await loadQueue(db, u, tomorrow);
    expect(next.newPaused).toBe(false);
    expect(next.freshCount).toBe(10);
  });
});
