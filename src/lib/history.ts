import { dayKey, dayStart } from "@/lib/time";

/** Tage im Verlauf: heute und die Tage davor. */
export const HISTORY_DAYS = 30;

/** Bewertungen je Ergebnis, in der Reihenfolge der Knöpfe beim Lernen. */
export type RatingCounts = [again: number, hard: number, good: number, easy: number];

/** Ein Berliner Tag (`YYYY-MM-DD`) mit seinen Bewertungen. */
export type HistoryDay = { day: string; counts: RatingCounts };

export type History = { days: HistoryDay[]; totals: RatingCounts; total: number; studyDays: number };

/** Der Tag vor `d`; über die Tagesgrenze statt fester 24 h, damit Zeitumstellungen keinen Tag doppeln. */
const previousDay = (d: Date) => new Date(dayStart(d).getTime() - 1);

/** Ein Zeitpunkt in jedem Tag des Zeitraums, ältester zuerst. */
function daysUpTo(now: Date): Date[] {
  const days = [now];
  while (days.length < HISTORY_DAYS) days.unshift(previousDay(days[0]));
  return days;
}

/** Erster Augenblick des ältesten Tags im Zeitraum. */
export function historyStart(now: Date): Date {
  return dayStart(daysUpTo(now)[0]);
}

/** Bewertungen beim Lernen je Berliner Tag der letzten 30 Tage, auch für Tage ohne Bewertung. */
export function dailyRatings(logs: { rating: number; reviewedAt: Date }[], now: Date): History {
  const days: HistoryDay[] = daysUpTo(now).map((d) => ({ day: dayKey(d), counts: [0, 0, 0, 0] }));
  const byDay = new Map(days.map((d) => [d.day, d.counts]));
  const totals: RatingCounts = [0, 0, 0, 0];
  for (const { rating, reviewedAt } of logs) {
    const counts = byDay.get(dayKey(reviewedAt));
    if (!counts || rating < 1 || rating > 4) continue;
    counts[rating - 1]++;
    totals[rating - 1]++;
  }
  const sum = (c: RatingCounts) => c[0] + c[1] + c[2] + c[3];
  return { days, totals, total: sum(totals), studyDays: days.filter((d) => sum(d.counts) > 0).length };
}
