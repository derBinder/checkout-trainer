import { and, eq, gte } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { reviewLog } from "@/lib/db/schema";
import { dayStart } from "@/lib/time";

/** Schwierig ist eine Karte mit „Nochmal“ beim Lernen in so vielen Berliner Tagen bis heute. */
export const HARD_DAYS = 30;

const HOUR_MS = 60 * 60 * 1000;
const AGAIN = 1;

/** Beginn des ältesten der HARD_DAYS Berliner Tage, heute mitgezählt. */
export function hardSince(now: Date): Date {
  // Vom Mittag aus zurückgerechnet landet man auch über eine Zeitumstellung im richtigen Tag.
  const midday = dayStart(now).getTime() + 12 * HOUR_MS;
  return dayStart(new Date(midday - (HARD_DAYS - 1) * 24 * HOUR_MS));
}

/** Die Karten, die das Konto seit hardSince(now) mindestens einmal mit „Nochmal“ bewertet hat. */
export async function loadHardCardIds(db: Db, userId: string, now: Date): Promise<Set<string>> {
  const rows = await db
    .selectDistinct({ cardId: reviewLog.cardId })
    .from(reviewLog)
    .where(and(eq(reviewLog.userId, userId), eq(reviewLog.rating, AGAIN), gte(reviewLog.reviewedAt, hardSince(now))));
  return new Set(rows.map((r) => r.cardId));
}
