"use client";

import { useState } from "react";
import { useDictionary } from "@/i18n/client";
import type { RatingCounts } from "@/lib/history";
import { cn } from "@/lib/utils";
import { RATING_FILL } from "./history-parts";

export type ChartDay = { day: string; label: string; counts: RatingCounts };

const total = (c: RatingCounts) => c[0] + c[1] + c[2] + c[3];

/**
 * Ein gestapelter Balken je Tag, von unten Nochmal, Schwer, Gut, Leicht. Die Zeile darüber nennt
 * einen Tag, anfangs heute; ein Tipp auf einen Balken wählt dessen Tag und rahmt ihn ein.
 */
export function HistoryChart({ days, start }: { days: ChartDay[]; start: string }) {
  const t = useDictionary();
  // Der Tag selbst statt seiner Position: Activity behält den Zustand, auch wenn das Fenster weiterrückt.
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...days.map((d) => total(d.counts)));
  const ratings = t.study.session.ratings;
  const countsText = (c: RatingCounts) => c.map((n, i) => `${n} ${ratings[(i + 1) as 1 | 2 | 3 | 4]}`).join(", ");
  const dayText = (d: ChartDay) =>
    total(d.counts) ? t.stats.history.dayLine(d.label, total(d.counts)) : t.stats.history.dayNone(d.label);
  const shown = days.find((d) => d.day === picked) ?? days[days.length - 1];

  return (
    <figure aria-label={t.stats.history.chartLabel} className="flex flex-col gap-4">
      <p aria-live="polite" className="flex min-h-11 flex-col">
        <span className="font-bold">{dayText(shown)}</span>
        {total(shown.counts) > 0 && <span className="text-sm text-muted-foreground">{countsText(shown.counts)}</span>}
      </p>
      <div>
        <div className="flex h-40 items-end gap-0.5 border-b">
          {days.map((d) => {
            const n = total(d.counts);
            const selected = picked === d.day;
            return (
              <button
                key={d.day}
                type="button"
                aria-label={n ? `${dayText(d)}, ${countsText(d.counts)}` : dayText(d)}
                aria-pressed={selected}
                onClick={() => setPicked(d.day)}
                className="flex h-full min-w-0 flex-1 items-end outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span
                  // Höhe aus den Daten, deshalb als style statt als Tailwind-Klasse.
                  style={{ height: n ? `${(n / max) * 100}%` : undefined }}
                  className={cn(
                    "flex w-full flex-col-reverse",
                    !n && "h-0",
                    selected && "outline-2 outline-offset-1 outline-foreground",
                    selected && !n && "h-1 bg-foreground",
                  )}
                >
                  {d.counts.map((count, r) => (
                    <span key={r} style={{ flexGrow: count }} className={RATING_FILL[r]} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
          <span>{start}</span>
          <span>{t.stats.history.axisToday}</span>
        </div>
      </div>
    </figure>
  );
}
