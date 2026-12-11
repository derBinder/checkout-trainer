import { and, eq, gte, lte, sql } from "drizzle-orm";
import { cardById, cardOrderFor } from "@/lib/cards";
import type { Db } from "@/lib/db";
import { cardState, reviewLog, streakDay, user } from "@/lib/db/schema";
import { isCardOn, NO_EXTRA_CARDS, type ExtraCards } from "@/lib/extra-cards";
import { EXTRA_SELECT, extraCardsOf } from "@/lib/extra-cards-db";
import { historyStart } from "@/lib/history";
import { rate, retrievability, type Rating, type SrsState } from "@/lib/srs/fsrs";
import {
  buildQueue,
  effectiveNewLimit,
  effectiveReviewLimit,
  type NewCardAllowance,
  type ReviewAllowance,
} from "@/lib/srs/queue";
import { dayEnd, dayKey, dayStart } from "@/lib/time";

type QueueUser = { id: string; newPerDay: number };

export type ReviewResult = { ok: true } | { ok: false; reason: "unknown-card" | "off" | "stale" | "limit" | "invalid" };

/** Die ganze Zeile: Die Reihenfolge braucht die Abrufwahrscheinlichkeit, und die rechnet mit dem ganzen Lernstand. */
type QueueRow = typeof cardState.$inferSelect;

/**
 * Heutige Warteschlange aus den Lernständen eines Nutzers, seinen Tageslimits und seinen
 * Zusatzkarten: Ausgeschaltete Karten werden weder neu eingeführt noch als fällig gezeigt,
 * ihr Lernstand bleibt. Heute eingeführt zählt jede Karte, wie beim Tageslimit in applyReview.
 * `reviewedToday`: heute bewertete Karten, sie verbrauchen das Limit für Wiederholungen.
 * Neue Karten pausieren, solange Karten warten, und an einem Tag mit freigeschalteten
 * Wiederholungen bis zum Tagesende: Der Knopf verspricht nur Wiederholungen.
 */
export function queueFromRows(
  rows: QueueRow[],
  allowance: NewCardAllowance & ReviewAllowance,
  now: Date,
  extras: ExtraCards,
  reviewedToday: readonly string[] = [],
) {
  const order = cardOrderFor(extras);
  const start = dayStart(now);
  const end = dayEnd(now);
  const isToday = (r: QueueRow) => r.introducedAt >= start && r.introducedAt <= end;
  const introducedToday = rows.filter(isToday).length;
  const limit = effectiveNewLimit(allowance, now);
  const reviewsGrantedToday = allowance.extraReviewDay === dayKey(now);
  const { due, fresh, waiting } = buildQueue({
    order,
    states: rows.map((r) => ({
      cardId: r.cardId,
      due: r.due,
      // Nur heute fällige Karten werden sortiert; die übrigen brauchen den Wert nicht.
      retrievability: r.due <= end ? retrievability(r, now) : 1,
      newToday: isToday(r),
    })),
    now,
    newPerDay: reviewsGrantedToday ? 0 : limit,
    introducedToday,
    reviewLimit: effectiveReviewLimit(allowance, now),
    reviewedToday: new Set(reviewedToday),
  });
  const seen = new Set(rows.map((r) => r.cardId));
  return {
    due,
    fresh,
    /** Fällig, aber über dem heutigen Limit: wartet auf morgen oder auf weitere Wiederholungen. */
    waiting,
    newPaused: waiting > 0 || reviewsGrantedToday,
    introducedToday,
    /**
     * Heute noch offene neue Karten, auch wenn keine ungesehene mehr übrig ist. Nach freigeschalteten
     * Wiederholungen 0, weil neue Karten bis Tagesende pausieren; wartende Karten zählen nicht, die Pause endet mit ihnen.
     */
    newLeftToday: reviewsGrantedToday ? 0 : Math.max(0, limit - introducedToday),
    unseenCount: order.filter((id) => !seen.has(id)).length,
  };
}

/** Tageslimit und Zusatzkarten für queueFromRows: Extrakarten und Schalter stehen nicht in der Sitzung, nur in der Datenbank. */
async function loadQueueSettings(db: Db, u: QueueUser) {
  const [extra] = await db
    .select({
      extraNewDay: user.extraNewDay,
      extraNewCount: user.extraNewCount,
      extraReviewDay: user.extraReviewDay,
      extraReviewCount: user.extraReviewCount,
      ...EXTRA_SELECT,
    })
    .from(user)
    .where(eq(user.id, u.id));
  return {
    allowance: {
      newPerDay: u.newPerDay,
      extraNewDay: extra?.extraNewDay ?? null,
      extraNewCount: extra?.extraNewCount ?? 0,
      extraReviewDay: extra?.extraReviewDay ?? null,
      extraReviewCount: extra?.extraReviewCount ?? 0,
    },
    extras: extra ? extraCardsOf(extra) : NO_EXTRA_CARDS,
  };
}

export async function loadQueue(db: Db, u: QueueUser, now: Date) {
  const [rows, settings, reviewedToday] = await Promise.all([
    db.select().from(cardState).where(eq(cardState.userId, u.id)),
    loadQueueSettings(db, u),
    loadReviewedToday(db, u.id, now),
  ]);
  const { due, fresh, waiting, newPaused, unseenCount, newLeftToday } = queueFromRows(
    rows,
    settings.allowance,
    now,
    settings.extras,
    reviewedToday,
  );
  return {
    cardIds: [...due, ...fresh],
    dueCount: due.length,
    freshCount: fresh.length,
    waitingCount: waiting,
    newPaused,
    reviewedToday,
    unseenCount,
    newLeftToday,
    states: Object.fromEntries(rows.map((r) => [r.cardId, r])),
  };
}

/** Karten, die der Nutzer an diesem Berliner Tag bewertet hat, je einmal. Nur die Lernseite braucht sie. */
export async function loadReviewedToday(db: Db, userId: string, now: Date): Promise<string[]> {
  const rows = await db
    .selectDistinct({ cardId: reviewLog.cardId })
    .from(reviewLog)
    .where(
      and(
        eq(reviewLog.userId, userId),
        gte(reviewLog.reviewedAt, dayStart(now)),
        lte(reviewLog.reviewedAt, dayEnd(now)),
      ),
    );
  return rows.map((r) => r.cardId);
}

function isRating(v: unknown): v is Rating {
  return v === 1 || v === 2 || v === 3 || v === 4;
}

export async function applyReview(
  db: Db,
  u: QueueUser,
  input: { cardId: string; rating: Rating; reps: number },
  now: Date,
): Promise<ReviewResult> {
  const { cardId, rating, reps } = input;
  if (!isRating(rating) || !Number.isInteger(reps) || reps < 0) {
    return { ok: false, reason: "invalid" };
  }
  const card = typeof cardId === "string" ? cardById(cardId) : undefined;
  if (!card) return { ok: false, reason: "unknown-card" };

  return db.transaction(async (tx): Promise<ReviewResult> => {
    // Serialises all reviews of one user, so the stale check, the daily limit
    // and both writes cannot interleave with a parallel request.
    // The extra allowance is read here, under the lock, never from the session.
    const [locked] = await tx
      .select({ extraNewDay: user.extraNewDay, extraNewCount: user.extraNewCount, ...EXTRA_SELECT })
      .from(user)
      .where(eq(user.id, u.id))
      .for("update");
    // Ausgeschaltete Zusatzkarten sind über keinen Weg zu bewerten, auch nicht aus
    // einer Lernsitzung, die vor dem Ausschalten geladen wurde.
    if (!isCardOn(card, locked ? extraCardsOf(locked) : NO_EXTRA_CARDS)) return { ok: false, reason: "off" };

    const [current] = await tx
      .select()
      .from(cardState)
      .where(and(eq(cardState.userId, u.id), eq(cardState.cardId, cardId)));

    if ((current?.reps ?? 0) !== reps) return { ok: false, reason: "stale" };

    const next = rate(current ?? null, rating, now);
    const stored: SrsState = { ...next };

    if (current) {
      // Conditional on reps as a second guard against concurrent writers.
      const updated = await tx
        .update(cardState)
        .set(stored)
        .where(and(eq(cardState.userId, u.id), eq(cardState.cardId, cardId), eq(cardState.reps, reps)))
        .returning({ cardId: cardState.cardId });
      if (updated.length === 0) return { ok: false, reason: "stale" };
    } else {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(cardState)
        .where(
          and(
            eq(cardState.userId, u.id),
            gte(cardState.introducedAt, dayStart(now)),
            lte(cardState.introducedAt, dayEnd(now)),
          ),
        );
      const limit = effectiveNewLimit(
        {
          newPerDay: u.newPerDay,
          extraNewDay: locked?.extraNewDay ?? null,
          extraNewCount: locked?.extraNewCount ?? 0,
        },
        now,
      );
      if (n >= limit) return { ok: false, reason: "limit" };
      const inserted = await tx
        .insert(cardState)
        .values({ userId: u.id, cardId, introducedAt: now, ...stored })
        .onConflictDoNothing()
        .returning({ cardId: cardState.cardId });
      if (inserted.length === 0) return { ok: false, reason: "stale" };
    }

    await tx.insert(reviewLog).values({ userId: u.id, cardId, rating, reviewedAt: now });
    // Die Serie liest nur die Tagestabelle, nicht review_log.
    await tx
      .insert(streakDay)
      .values({ userId: u.id, day: dayKey(now) })
      .onConflictDoNothing();
    return { ok: true };
  });
}

/** Berliner Tage (`YYYY-MM-DD`) mit mindestens einer Bewertung oder Übung, ohne Reihenfolge: genug für die Serie. */
export async function loadStreakDays(db: Db, userId: string): Promise<string[]> {
  const rows = await db.select({ day: streakDay.day }).from(streakDay).where(eq(streakDay.userId, userId));
  return rows.map((r) => r.day);
}

/** Rohdaten für den Verlauf: die Bewertungen der letzten 30 Berliner Tage und die Tage für die Serie. */
export async function loadHistoryData(db: Db, userId: string, now: Date) {
  const [logs, streakDays] = await Promise.all([
    db
      .select({ rating: reviewLog.rating, reviewedAt: reviewLog.reviewedAt })
      .from(reviewLog)
      .where(
        and(
          eq(reviewLog.userId, userId),
          gte(reviewLog.reviewedAt, historyStart(now)),
          lte(reviewLog.reviewedAt, dayEnd(now)),
        ),
      ),
    loadStreakDays(db, userId),
  ]);
  return { logs, streakDays };
}

/**
 * Rohdaten für die Statistik: alle Lernstände und Bewertungen eines Nutzers, seine Tage für die Serie
 * und die Zahlen der Warteschlange für die Prognose, aus denselben Lernständen.
 */
export async function loadStatsData(db: Db, u: QueueUser, now: Date) {
  const [states, logs, streakDays, settings] = await Promise.all([
    db.select().from(cardState).where(eq(cardState.userId, u.id)),
    db
      .select({ cardId: reviewLog.cardId, rating: reviewLog.rating, reviewedAt: reviewLog.reviewedAt })
      .from(reviewLog)
      .where(eq(reviewLog.userId, u.id))
      // Die id entscheidet bei gleicher Zeit: restDates spielt die Bewertungen in dieser Reihenfolge ab.
      .orderBy(reviewLog.reviewedAt, reviewLog.id),
    loadStreakDays(db, u.id),
    loadQueueSettings(db, u),
  ]);
  const { unseenCount, newLeftToday } = queueFromRows(states, settings.allowance, now, settings.extras);
  return { states, logs, streakDays, unseenCount, newLeftToday };
}
