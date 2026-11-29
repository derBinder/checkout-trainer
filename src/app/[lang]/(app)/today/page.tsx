import type { Metadata } from "next";
import { Suspense } from "react";
import { StreakChipSkeleton } from "@/components/streak-chip";
import { TodayOverview, TodayStreak } from "@/components/today/today-data";
import { TodayOverviewSkeleton } from "@/components/today/today-skeleton";
import { getDictionary } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: `${t.nav.today}${t.common.titleSuffix}` };
}

/** Gerüst ohne Datenzugriff; die Datenbausteine prüfen den Zugriff selbst. */
export default async function TodayPage() {
  const t = await getDictionary();
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="type-display text-3xl">{t.nav.today}</h1>
        <Suspense fallback={<StreakChipSkeleton t={t.streak} />}>
          <TodayStreak />
        </Suspense>
      </div>

      <Suspense fallback={<TodayOverviewSkeleton t={t} />}>
        <TodayOverview />
      </Suspense>
    </div>
  );
}
