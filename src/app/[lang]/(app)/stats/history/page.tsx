import type { Metadata } from "next";
import { Suspense } from "react";
import { HistoryStreak, StatsHistory } from "@/components/stats/history-data";
import { StatsHistorySkeleton } from "@/components/stats/history-skeleton";
import { StatsViewSwitch } from "@/components/stats/stats-parts";
import { StreakChipSkeleton } from "@/components/streak-chip";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.stats.history.metaTitle };
}

/** Gerüst ohne Datenzugriff; die Datenbausteine prüfen den Zugriff selbst. */
export default async function StatsHistoryPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="type-display text-3xl">{t.nav.stats}</h1>
          <Suspense fallback={<StreakChipSkeleton t={t.streak} />}>
            <HistoryStreak />
          </Suspense>
        </div>
        <StatsViewSwitch current="history" locale={locale} t={t.stats} />
      </div>

      <Suspense fallback={<StatsHistorySkeleton t={t.stats} />}>
        <StatsHistory />
      </Suspense>
    </div>
  );
}
