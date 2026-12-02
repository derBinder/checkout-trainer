import Link from "next/link";
import { LEVEL_CELL, LEVEL_SAMPLE } from "@/components/level-style";
import { SEGMENT_BAR, SEGMENT_HEIGHT } from "@/components/practice/practice-parts";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { localePath, ROUTES } from "@/i18n/paths";
import type { Level } from "@/lib/stats";
import { cn } from "@/lib/utils";

/**
 * Bausteine der Statistik, die Inhalt und Skeleton gemeinsam nutzen, damit beide
 * dieselben Maße haben. Rein darstellend, ohne Datenzugriff.
 */

/** Spalte unter dem Titel: Zähler, Raster, schwierigste Reste. */
export const STATS_BODY = "flex flex-col gap-10";

/** Zähler mit der Prognosezeile darunter. */
export const STATS_COUNTS = "flex flex-col gap-4";

/** Die Prognosezeile; das Skeleton hat dieselbe Zeilenhöhe (h-5 zu text-sm). */
export const FORECAST_LINE = "text-sm text-muted-foreground";

const COUNT_ORDER: Level[] = ["known", "learning", "new"];

/** Die drei Zähler, zugleich die Legende des Rasters; value rendert die Zahl je Lernstand. */
export function LevelCounts({ value, t }: { value: (level: Level) => React.ReactNode; t: Dictionary["stats"] }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      {COUNT_ORDER.map((level) => (
        <div key={level} className="flex flex-col gap-2">
          <dt className="order-2 flex items-center gap-1.5 type-label whitespace-nowrap">
            <span aria-hidden className={cn(LEVEL_SAMPLE, LEVEL_CELL[level])} />
            {t.levels[level]}
          </dt>
          <dd className="type-display text-5xl tabular-nums">{value(level)}</dd>
        </div>
      ))}
    </dl>
  );
}

const VIEWS = [
  { view: "overview", route: ROUTES.stats },
  { view: "history", route: ROUTES.statsHistory },
] as const;

/** Umschalter „Stand | Verlauf“ unter dem Titel, in der Form der Segmentleiste der Übungsseite. Ohne Nutzerdaten. */
export function StatsViewSwitch({
  current,
  locale,
  t,
}: {
  current: (typeof VIEWS)[number]["view"];
  locale: Locale;
  t: Dictionary["stats"];
}) {
  return (
    <nav aria-label={t.views.label} className={SEGMENT_BAR}>
      {VIEWS.map(({ view, route }) => {
        const active = view === current;
        return (
          <Link
            key={view}
            href={localePath(locale, route)}
            aria-current={active ? "page" : undefined}
            className={cn(
              SEGMENT_HEIGHT,
              "flex items-center justify-center rounded-field text-sm font-semibold outline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              active ? "bg-accent font-bold text-accent-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.views[view]}
          </Link>
        );
      })}
    </nav>
  );
}
