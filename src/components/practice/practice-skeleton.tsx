"use client";

import { LoadingRegion } from "@/components/loading-region";
import { SEGMENT_BAR, SEGMENT_HEIGHT } from "@/components/segment-style";
import { SWITCH_HINT, SWITCH_LABEL, SWITCH_ROW, SWITCH_TEXT } from "@/components/switch-row";
import { buttonShape } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { switchShape } from "@/components/ui/switch-shape";
import { useDictionary } from "@/i18n/client";
import { NO_EXTRA_CARDS } from "@/lib/extra-cards";
import { availableRanges } from "@/lib/practice/filter";
import { cn } from "@/lib/utils";
import {
  CHIP,
  CHIP_GRID,
  PRACTICE_BODY,
  PRACTICE_SECTION,
  SectionLabel,
  START_AREA,
  START_BUTTON_LAYOUT,
  STATUS_LINE,
} from "./practice-parts";

/** Das Gerüst kennt die Schalter nicht: die Bereiche ohne Zusatzkarten, wie bei neuen Konten. */
const SKELETON_RANGES = availableRanges(NO_EXTRA_CARDS);

/**
 * Übungsseite, solange die Karten laden: echte Beschriftungen, Skeletons in den
 * Maßen der Auswahl „Wege“ (die häufigste). Die unsichtbaren Mustertexte geben nur
 * die Höhe der Schrift vor und enthalten weder Kartenzahlen noch Lerninhalte.
 */
export function PracticeSkeleton() {
  const t = useDictionary().practice;
  return (
    <LoadingRegion className={PRACTICE_BODY}>
      <Skeleton className={SEGMENT_BAR}>
        <div className={SEGMENT_HEIGHT} />
      </Skeleton>
      <div className={PRACTICE_SECTION}>
        <SectionLabel>{t.range}</SectionLabel>
        <div className={CHIP_GRID}>
          {SKELETON_RANGES.map((range) => (
            <Skeleton key={range} className={CHIP} />
          ))}
        </div>
      </div>
      <div className={PRACTICE_SECTION}>
        <SectionLabel>{t.kind}</SectionLabel>
        <div className={CHIP_GRID}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className={CHIP} />
          ))}
        </div>
      </div>
      <div className={SWITCH_ROW}>
        <div className={SWITCH_TEXT}>
          <span className={SWITCH_LABEL}>{t.hardOnly}</span>
          {/* Mustertext ohne Zahl, nur für die Höhe. */}
          <Skeleton className={cn(SWITCH_HINT, "w-fit rounded-cell text-transparent")}>{t.hardHint(0)}</Skeleton>
        </div>
        <Skeleton className={cn(switchShape, "shrink-0")} />
      </div>
      <div className={START_AREA}>
        <Skeleton className={cn(STATUS_LINE, "w-fit rounded-cell text-transparent")}>{t.noRange}</Skeleton>
        <Skeleton className={cn(buttonShape("xl"), "text-transparent", START_BUTTON_LAYOUT)}>{t.start}</Skeleton>
      </div>
    </LoadingRegion>
  );
}
