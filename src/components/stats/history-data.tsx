import { cache } from "react";
import { StreakChip } from "@/components/streak-chip";
import { getDictionary, getLocale } from "@/i18n/server";
import { requireActiveUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { dailyRatings } from "@/lib/history";
import { loadHistoryData } from "@/lib/review/queries";
import { streakOf } from "@/lib/stats";
import { formatDay, formatWeekdayDay } from "@/lib/time";
import { cn } from "@/lib/utils";
import { HistoryChart } from "./history-chart";
import { HISTORY_BODY, HistoryTotals, RATING_FILL } from "./history-parts";

/**
 * Prüft zuerst den Zugriff, dann lädt sie die Bewertungen der letzten 30 Tage und die Serie.
 * cache(): Serie und Verlauf teilen sich innerhalb einer Anfrage eine Abfrage.
 */
const loadHistory = cache(async () => {
  const user = await requireActiveUser();
  const now = new Date();
  const { logs, streakDays } = await loadHistoryData(db, user.id, now);
  return { history: dailyRatings(logs, now), streak: streakOf(new Set(streakDays), now), now };
});

export async function HistoryStreak() {
  const [{ streak }, t] = await Promise.all([loadHistory(), getDictionary()]);
  return <StreakChip streak={streak} t={t.streak} />;
}

export async function StatsHistory() {
  const [{ history, now }, t, locale] = await Promise.all([loadHistory(), getDictionary(), getLocale()]);
  const h = t.stats.history;
  if (history.total === 0) {
    return (
      <div className={HISTORY_BODY}>
        <p className="text-muted-foreground">{h.empty}</p>
      </div>
    );
  }
  const last = history.days.length - 1;
  const days = history.days.map((d, i) => {
    const date = formatWeekdayDay(d.day, locale);
    return { ...d, label: i === last ? h.today(date) : date };
  });
  const ratings = t.study.session.ratings;

  return (
    <div className={HISTORY_BODY}>
      <HistoryTotals value={(key) => (key === "reviews" ? history.total : history.studyDays)} t={h} />
      <HistoryChart days={days} start={formatDay(history.days[0].day, locale, now)} />
      <div className="flex flex-col gap-2">
        {/* Vier Spalten mit der Zahl unter dem Namen: In einer Zeile passen Namen und Zahlen am Handy nicht. */}
        <ul className="grid grid-cols-4 gap-2 text-sm">
          {history.totals.map((n, r) => (
            <li key={r} className="flex flex-col">
              <span className="flex items-center gap-1.5 font-semibold">
                <span aria-hidden className={cn("size-3 shrink-0", RATING_FILL[r])} />
                {ratings[(r + 1) as 1 | 2 | 3 | 4]}
              </span>
              <span className="pl-4.5 text-muted-foreground tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{h.practiceNote}</p>
      </div>
    </div>
  );
}
