import { dayEnd, dayKey } from "../time";

export type NewCardAllowance = {
  newPerDay: number;
  extraNewDay: string | null;
  extraNewCount: number;
};

/**
 * Heutiges Limit für neue Karten: die Einstellung plus die Extrakarten,
 * wenn sie für den heutigen Berliner Tag gewährt wurden.
 */
export function effectiveNewLimit(a: NewCardAllowance, now: Date): number {
  return a.newPerDay + (a.extraNewDay === dayKey(now) ? a.extraNewCount : 0);
}

/** Höchstens so viele Wiederholungen je Berliner Tag, ohne heute eingeführte Karten. */
export const REVIEW_LIMIT = 20;

export type ReviewAllowance = {
  extraReviewDay: string | null;
  extraReviewCount: number;
};

/** Heutiges Limit für Wiederholungen: REVIEW_LIMIT plus die heute freigegebenen weiteren Wiederholungen. */
export function effectiveReviewLimit(a: ReviewAllowance, now: Date): number {
  return REVIEW_LIMIT + (a.extraReviewDay === dayKey(now) ? a.extraReviewCount : 0);
}

type QueueState = { cardId: string; due: Date; retrievability: number; newToday: boolean };

/**
 * Heutige Warteschlange. Fällige Karten kommen die wackligsten zuerst, höchstens
 * `reviewLimit` am Tag; heute schon bewertete zählen mit. Was darüber hinaus fällig ist,
 * wartet (`waiting`), und solange etwas wartet, gibt es keine neuen Karten.
 */
export function buildQueue(input: {
  order: string[];
  states: QueueState[];
  now: Date;
  newPerDay: number;
  introducedToday: number;
  reviewLimit: number;
  reviewedToday: ReadonlySet<string>;
}): { due: string[]; fresh: string[]; waiting: number } {
  const { order, states, now, newPerDay, introducedToday, reviewLimit, reviewedToday } = input;
  const position = new Map(order.map((id, i) => [id, i]));
  const end = dayEnd(now).getTime();
  // Gleichstände sind häufig (ganze Tage), deshalb eindeutig: „Heute“ und die Lernseite zeigen dieselben Karten.
  const weakestFirst = (a: QueueState, b: QueueState) =>
    a.retrievability - b.retrievability ||
    a.due.getTime() - b.due.getTime() ||
    position.get(a.cardId)! - position.get(b.cardId)!;

  const candidates = states.filter((s) => position.has(s.cardId) && s.due.getTime() <= end);
  // Heute schon bewertete Karten („Nochmal“) bleiben und haben ihren Platz bereits verbraucht.
  const again = candidates.filter((s) => reviewedToday.has(s.cardId));
  const others = candidates.filter((s) => !reviewedToday.has(s.cardId)).sort(weakestFirst);
  // Nur Karten, die gerade an sind: Eine danach ausgeschaltete Zusatzkarte gibt ihren Platz frei.
  const used = states.filter((s) => position.has(s.cardId) && reviewedToday.has(s.cardId) && !s.newToday).length;
  const slots = Math.max(0, reviewLimit - used);
  const due = [...again, ...others.slice(0, slots)].sort(weakestFirst).map((s) => s.cardId);
  const waiting = Math.max(0, others.length - slots);

  const seen = new Set(states.map((s) => s.cardId));
  const budget = waiting > 0 ? 0 : Math.max(0, newPerDay - introducedToday);
  const fresh = order.filter((id) => !seen.has(id)).slice(0, budget);

  return { due, fresh, waiting };
}
