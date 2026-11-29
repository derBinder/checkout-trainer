import { State } from "ts-fsrs";
import { cardById } from "@/lib/cards";
import { MAX_REST, MIN_REST } from "@/lib/darts/checkouts";
import { dayKey, dayStart } from "@/lib/time";

export type Level = "new" | "learning" | "known";

export type Streak = { days: number; paused: boolean; today: boolean };

export type Stats = {
  counts: Record<Level, number>;
  /** Ein Eintrag für jeden Rest von 2 bis 170. */
  levels: Record<number, Level>;
  /**
   * Berliner Tage mit Bewertung oder Übung, endend heute oder gestern. Ein Fehltag wird überbrückt, wenn der Tag davor
   * bewertet ist und die letzte Überbrückung mindestens 7 Tage zurückliegt. `paused`: heute und gestern
   * ohne Bewertung, gestern wird überbrückt. `today`: heute (Berliner Tag) mindestens eine Bewertung, die Serie
   * ist also heute schon verlängert.
   */
  streak: Streak;
  /** Bis zu fünf Reste mit den meisten „Nochmal“, absteigend. */
  hardest: { rest: number; again: number }[];
};

export type StatsInput = {
  states: { cardId: string; state: number; scheduledDays: number }[];
  logs: { cardId: string; rating: number; reviewedAt: Date }[];
  /** Berliner Tage aus loadStreakDays, mit Bewertung oder Übung; sie zählen nur für die Serie. */
  practiceDays?: string[];
  now: Date;
};

const KNOWN_MIN_DAYS = 21;
const HARDEST_LIMIT = 5;
const AGAIN = 1;

export function levelOf(state: number, scheduledDays: number): Level {
  return state === State.Review && scheduledDays >= KNOWN_MIN_DAYS ? "known" : "learning";
}

/** Serie aus den Berliner Tagen (`YYYY-MM-DD`) mit mindestens einer Bewertung oder Übung. */
export function streakOf(days: ReadonlySet<string>, now: Date): Streak {
  const previousDay = (d: Date) => new Date(dayStart(d).getTime() - 1);
  const today = days.has(dayKey(now));
  let day = today ? now : previousDay(now);
  let count = 0;
  let sinceBridge = Infinity; // Tage seit der letzten Überbrückung, in Schritten (Zeitumstellung)
  let paused = false;
  let first = true;
  while (true) {
    const before = previousDay(day);
    if (days.has(dayKey(day))) count++;
    else if (sinceBridge >= 7 && days.has(dayKey(before))) {
      sinceBridge = 0;
      if (first) paused = true; // nur die Lücke gestern bedeutet Pause, ältere Überbrückungen nicht
    } else break;
    sinceBridge++;
    first = false;
    day = before;
  }
  return { days: count, paused, today };
}

/** Stufe jedes Rests von 2 bis 170 und wie viele Reste auf jeder Stufe stehen. */
export function levelsOf(states: StatsInput["states"]): Pick<Stats, "levels" | "counts"> {
  const levels: Record<number, Level> = {};
  for (let rest = MIN_REST; rest <= MAX_REST; rest++) levels[rest] = "new";
  for (const s of states) {
    const card = cardById(s.cardId);
    // Nur die Rest- oder Bogey-Karte bestimmt die Stufe, nicht Fehlwurf- oder Zwei-Dart-Karten.
    if (card && (card.kind === "rest" || card.kind === "bogey")) levels[card.rest] = levelOf(s.state, s.scheduledDays);
  }

  const counts: Record<Level, number> = { new: 0, learning: 0, known: 0 };
  for (const level of Object.values(levels)) counts[level]++;
  return { levels, counts };
}

export function summarize({ states, logs, practiceDays = [], now }: StatsInput): Stats {
  const { levels, counts } = levelsOf(states);

  const againByRest = new Map<number, number>();
  for (const l of logs) {
    const card = cardById(l.cardId);
    // Reste über 170 zeigt das Raster nicht, die Detailansicht kann sie nicht öffnen.
    if (!card || l.rating !== AGAIN || card.rest > MAX_REST) continue;
    againByRest.set(card.rest, (againByRest.get(card.rest) ?? 0) + 1);
  }
  const hardest = [...againByRest]
    .map(([rest, again]) => ({ rest, again }))
    .sort((a, b) => b.again - a.again || a.rest - b.rest)
    .slice(0, HARDEST_LIMIT);

  // Die Serie zählt jeden Tag mit Bewertung, auch einer inzwischen unbekannten Karte, und jeden Übungstag, wie loadStreakDays.
  const days = new Set([...logs.map((l) => dayKey(l.reviewedAt)), ...practiceDays]);
  return { counts, levels, streak: streakOf(days, now), hardest };
}
