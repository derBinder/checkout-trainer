import { cache } from "react";
import { StreakChip } from "@/components/streak-chip";
import { getDictionary, getLocale } from "@/i18n/server";
import { requireActiveUser } from "@/lib/auth/guard";
import { db } from "@/lib/db";
import { dailyRatings } from "@/lib/history";
import { loadHistoryData } from "@/lib/review/queries";
import { streakOf } from "@/lib/stats";
import { formatDay, formatWeekdayDay } from "@/lib/time";
import { HistoryChart } from "./history-chart";
import { HISTORY_BODY, HistoryLegend, HistoryTotals } from "./history-parts";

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

  return (
    <div className={HISTORY_BODY}>
      <HistoryTotals value={(key) => (key === "reviews" ? history.total : history.studyDays)} t={h} />
      <HistoryChart days={days} start={formatDay(history.days[0].day, locale, now)} />
      <HistoryLegend value={(index) => history.totals[index]} ratings={t.study.session.ratings} note={h.practiceNote} />
    </div>
  );
}
