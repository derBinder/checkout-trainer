import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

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

/** Legende mit Summen je Ergebnis und der Hinweis, woher die Bewertungen stammen; value rendert die Zahl zum Index 0 (Nochmal) bis 3 (Leicht). */
export function HistoryLegend({
  value,
  ratings,
  note,
}: {
  value: (index: number) => React.ReactNode;
  ratings: Dictionary["study"]["session"]["ratings"];
  note: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* Vier Spalten mit der Zahl unter dem Namen: In einer Zeile passen Namen und Zahlen am Handy nicht. */}
      <ul className="grid grid-cols-4 gap-2 text-sm">
        {RATING_FILL.map((fill, r) => (
          <li key={fill} className="flex flex-col">
            <span className="flex items-center gap-1.5 font-semibold">
              <span aria-hidden className={cn("size-3 shrink-0", fill)} />
              {ratings[(r + 1) as 1 | 2 | 3 | 4]}
            </span>
            <div className="pl-4.5 text-muted-foreground tabular-nums">{value(r)}</div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
  );
}
