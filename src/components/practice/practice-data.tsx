import { cardView } from "@/components/study/card-view";
import { getDictionary } from "@/i18n/server";
import { requireActiveUser } from "@/lib/auth/guard";
import { CARDS, cardsFor } from "@/lib/cards";
import { checkFor } from "@/lib/darts/judge";
import { db } from "@/lib/db";
import { loadExtraCards } from "@/lib/extra-cards-db";
import { availableRanges, practiceGroups } from "@/lib/practice/filter";
import { loadHardCardIds } from "@/lib/practice/hard-cards";
import { mathSolutions } from "@/lib/practice/math";
import { PracticeHost, type PracticeCard } from "./practice-host";

/**
 * Prüft zuerst den Zugriff, dann gibt er die Karten fertig für die Anzeige an den
 * Browser, der filtert und zieht. Freies Üben umfasst auch Karten, die im Lernplan
 * noch nicht freigeschaltet sind, aber nur Zusatzkarten eingeschalteter Arten.
 * „Schwierig“ sind Karten mit „Nochmal“ in den letzten 30 Tagen (hard-cards.ts).
 *
 * Ansicht und Prüfung gehen bewusst vollständig mit. Gemessen (29.11.2026): 160 KB
 * JSON bei 402 Karten bis 266 KB bei 683, komprimiert aber nur 12,7–18,6 KB gzip
 * bzw. 7,7–11,3 KB Brotli. Streichen ließe sich wenig: `answer.label`/`answer.big`
 * gleich der Frage spart rund 6 KB roh und wenige hundert Bytes komprimiert, kostet
 * aber optionale Felder in der Ansicht, die auch die Lernseite nutzt. `check.best`
 * und `answer.slots` sind keine Dopplung: Die Prüfung hält ausgeschriebene Wege (bei
 * geteiltem Ziel zwei), die Felder die Tabellenschreibweise samt geworfener oder
 * verbrauchter Darts davor.
 */
export async function PracticeData() {
  const user = await requireActiveUser();
  const now = new Date();
  const [t, extras, hard] = await Promise.all([
    getDictionary().then((d) => d.study),
    loadExtraCards(db, user.id),
    loadHardCardIds(db, user.id, now),
  ]);
  const cards: PracticeCard[] = cardsFor(extras).map((card) => ({
    id: card.id,
    rest: card.rest,
    groups: practiceGroups(card),
    hard: hard.has(card.id),
    view: cardView(card, t),
    check: checkFor(card),
  }));
  return <PracticeHost cards={cards} solutions={mathSolutions(CARDS)} ranges={availableRanges(extras)} />;
}
