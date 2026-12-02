import { LoadingRegion } from "@/components/loading-region";
import { Skeleton } from "@/components/ui/skeleton";
import type { Dictionary } from "@/i18n/dictionaries";
import { HISTORY_BODY, HistoryLegend, HistoryTotals } from "./history-parts";

/** Verlauf, solange StatsHistory lädt: echte Beschriftungen, Skeletons für Zahlen, Tageszeile und Diagramm. */
export function StatsHistorySkeleton({ t }: { t: Dictionary }) {
  return (
    <LoadingRegion className={HISTORY_BODY}>
      <HistoryTotals
        value={() => <Skeleton className="w-fit rounded-cell text-transparent">000</Skeleton>}
        t={t.stats.history}
      />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-11 w-64 max-w-full rounded-cell" />
        <Skeleton className="h-40 w-full rounded-cell" />
      </div>
      <HistoryLegend
        value={() => <Skeleton className="w-fit rounded-cell text-transparent">00</Skeleton>}
        ratings={t.study.session.ratings}
        note={t.stats.history.practiceNote}
      />
    </LoadingRegion>
  );
}
