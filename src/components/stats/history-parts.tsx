import type { Dictionary } from "@/i18n/dictionaries";

/**
 * Bausteine des Verlaufs, die Inhalt und Skeleton gemeinsam nutzen, damit beide
 * dieselben Maße haben. Rein darstellend, ohne Datenzugriff.
 */

/** Spalte unter dem Umschalter: Kennzahlen, Diagramm, Legende. */
export const HISTORY_BODY = "flex flex-col gap-8";

/** Füllung je Ergebnis, in der Reihenfolge Nochmal, Schwer, Gut, Leicht. */
export const RATING_FILL = ["bg-rating-again", "bg-rating-hard", "bg-rating-good", "bg-rating-easy"] as const;

/** Bewertungen und Lerntage im Zeitraum; value rendert die Zahl. */
export function HistoryTotals({
  value,
  t,
}: {
  value: (key: "reviews" | "studyDays") => React.ReactNode;
  t: Dictionary["stats"]["history"];
}) {
  return (
    <dl className="flex gap-8">
      {(["reviews", "studyDays"] as const).map((key) => (
        <div key={key} className="flex flex-col gap-1">
          <dt className="order-2 text-sm text-muted-foreground">{t[key]}</dt>
          <dd className="type-display text-5xl tabular-nums">{value(key)}</dd>
        </div>
      ))}
    </dl>
  );
}
