import type { Metadata } from "next";
import { Suspense } from "react";
import { StatsOverview, StatsStreak } from "@/components/stats/stats-data";
import { StatsViewSwitch } from "@/components/stats/stats-parts";
import { StatsOverviewSkeleton } from "@/components/stats/stats-skeleton";
import { StreakChipSkeleton } from "@/components/streak-chip";
import { getDictionary, getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.nav.stats };
}

/** Gerüst ohne Datenzugriff; die Datenbausteine prüfen den Zugriff selbst. */
export default async function StatsPage() {
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="type-display text-3xl">{t.nav.stats}</h1>
          <Suspense fallback={<StreakChipSkeleton t={t.streak} />}>
            <StatsStreak />
          </Suspense>
        </div>
        <StatsViewSwitch current="overview" locale={locale} t={t.stats} />
      </div>

      <Suspense fallback={<StatsOverviewSkeleton t={t.stats} />}>
        <StatsOverview />
      </Suspense>
    </div>
  );
}
