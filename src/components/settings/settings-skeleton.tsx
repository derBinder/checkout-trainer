import { LoadingRegion } from "@/components/loading-region";
import { SWITCH_HINT, SWITCH_LABEL, SWITCH_ROW, SWITCH_TEXT } from "@/components/switch-row";
import { buttonShape } from "@/components/ui/button";
import { inputShape } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { switchShape } from "@/components/ui/switch-shape";
import type { Dictionary } from "@/i18n/dictionaries";
import { EXTRA_CARD_COUNTS, EXTRA_KINDS } from "@/lib/extra-cards";
import { cn } from "@/lib/utils";
import { EXTRA_LIST, SECTION_TITLE, SETTINGS_SECTION } from "./settings-parts";

/** Platzhalter in Feldhöhe, solange der gespeicherte Wert lädt. */
export function NewPerDayFieldSkeleton() {
  return (
    <LoadingRegion>
      <Skeleton className={cn(inputShape, "border-transparent")} />
    </LoadingRegion>
  );
}

/**
 * Abschnitt „Konto löschen" im Normalfall (kein Betreiberkonto): Überschrift und Knopf
 * als Skeleton, weil der Abschnitt beim Betreiber ganz entfällt.
 */
export function DeleteAccountSectionSkeleton({ title }: { title: string }) {
  return (
    <LoadingRegion className={SETTINGS_SECTION}>
      <Skeleton className={cn(SECTION_TITLE, "w-fit rounded-cell text-transparent")}>{title}</Skeleton>
      <Skeleton className={cn(buttonShape("xl"), "text-transparent")}>{title}</Skeleton>
    </LoadingRegion>
  );
}

/** Zusatzkarten: Titel und Sätze stehen schon da (keine Nutzerdaten), nur die Schalter laden nach. */
export function ExtraCardsSkeleton({ t }: { t: Dictionary["settings"]["extraCards"] }) {
  return (
    <LoadingRegion className={EXTRA_LIST}>
      {EXTRA_KINDS.map((kind) => (
        <div key={kind} className={SWITCH_ROW}>
          <div className={SWITCH_TEXT}>
            <span className={SWITCH_LABEL}>{t.kinds[kind].label}</span>
            <span className={SWITCH_HINT}>{t.kinds[kind].hint(EXTRA_CARD_COUNTS[kind])}</span>
          </div>
          <Skeleton className={cn(switchShape, "shrink-0")} />
        </div>
      ))}
    </LoadingRegion>
  );
}
