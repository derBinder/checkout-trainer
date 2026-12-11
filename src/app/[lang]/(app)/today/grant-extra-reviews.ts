import { eq } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { cardState, user } from "@/lib/db/schema";
import { EXTRA_SELECT, extraCardsOf } from "@/lib/extra-cards-db";
import { loadReviewedToday, queueFromRows } from "@/lib/review/queries";
import { dayKey } from "@/lib/time";

/** Weitere Wiederholungen pro Tippen auf „Weitere 10 Karten wiederholen“. */
export const EXTRA_REVIEW_STEP = 10;

export type GrantReviewsResult = { ok: true } | { ok: false; reason: "inactive" | "not-done" | "none-waiting" };

/**
 * Hebt das heutige Limit für Wiederholungen um EXTRA_REVIEW_STEP, wenn die heutigen Karten
 * erledigt sind und noch Karten warten. Eine Obergrenze braucht es nicht: Solange die letzte
 * Freigabe nicht abgearbeitet ist, lehnt die Prüfung auf offene Karten (`not-done`) ab.
 * Unter derselben Zeilensperre wie applyReview und grantExtraNewCards.
 */
export async function grantExtraReviews(db: Db, userId: unknown, now: Date): Promise<GrantReviewsResult> {
  if (typeof userId !== "string" || userId === "") return { ok: false, reason: "inactive" };

  return db.transaction(async (tx): Promise<GrantReviewsResult> => {
    const [u] = await tx
      .select({
        status: user.status,
        newPerDay: user.newPerDay,
        extraNewDay: user.extraNewDay,
        extraNewCount: user.extraNewCount,
        extraReviewDay: user.extraReviewDay,
        extraReviewCount: user.extraReviewCount,
        ...EXTRA_SELECT,
      })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    if (!u || u.status !== "active") return { ok: false, reason: "inactive" };

    const [rows, reviewedToday] = await Promise.all([
      tx.select().from(cardState).where(eq(cardState.userId, userId)),
      loadReviewedToday(tx, userId, now),
    ]);
    const { due, fresh, waiting } = queueFromRows(rows, u, now, extraCardsOf(u), reviewedToday);
    if (due.length + fresh.length > 0) return { ok: false, reason: "not-done" };
    if (waiting === 0) return { ok: false, reason: "none-waiting" };

    const today = dayKey(now);
    // Eine Freigabe von einem früheren Tag verfällt und wird ersetzt.
    const current = u.extraReviewDay === today ? u.extraReviewCount : 0;
    await tx
      .update(user)
      .set({ extraReviewDay: today, extraReviewCount: current + EXTRA_REVIEW_STEP })
      .where(eq(user.id, userId));
    return { ok: true };
  });
}
