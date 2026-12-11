# Tageslimit für Wiederholungen und Pause für neue Karten

Issue: #146

## Absicht

Nach ein paar Tagen mit wenig Lernen waren über 60 Karten fällig. Die Sitzung dauerte sehr lange, und es fühlte sich an, als käme man nie mehr hinterher. Zusätzlich kamen weiter neue Karten dazu, die ein paar Tage später selbst fällig wurden. So wuchs der Rückstau weiter.

Ziel: Eine Sitzung bleibt kurz, auch nach einer Pause. Der Rückstau baut sich über ein paar Tage ab, statt weiter zu wachsen.

## Ansätze

1. **Tageslimit, die wackligsten zuerst, und Pause für neue Karten** (gewählt). Es gibt höchstens 20 Wiederholungen am Tag, die Karten mit der niedrigsten Abrufwahrscheinlichkeit zuerst. Solange Karten über das Limit hinaus warten, gibt es keine neuen Karten.
2. Rückstau einmalig auf die nächsten Tage verteilen. Verworfen: Das ändert gespeicherte Fälligkeiten und verdeckt, wie viel tatsächlich wackelt.
3. Nur Runden zu 20 Karten. Verworfen: Das ändert nur das Gefühl, der Rückstau wächst weiter.

## Verhalten

- **Limit:** 20 Wiederholungen je Berliner Tag. Das ist eine feste Konstante, keine Einstellung. *(meine Entscheidung)*
- **Wiederholung** ist jede Karte, die nicht heute eingeführt wurde. Neue Karten zählen nicht zum Limit, für sie gilt weiter „Neue Karten pro Tag“.
- **Tagesgedächtnis:** Heute schon wiederholte Karten verbrauchen das Limit. Wer die App neu öffnet, bekommt nicht wieder 20 Karten, sondern nur den Rest. Gezählt werden die verschiedenen Karten, die heute bewertet wurden und vor heute eingeführt sind.
- **„Nochmal“-Karten:** Eine heute schon bewertete Karte, die noch fällig ist, bleibt immer in der Warteschlange und verbraucht keinen zweiten Platz.
- **Reihenfolge:** Die fälligen Karten werden nach Abrufwahrscheinlichkeit sortiert, die niedrigste zuerst. Sie kommt aus der Vergessenskurve von FSRS, berechnet aus `stability` und den Berliner Tagen seit `lastReview`, so wie `rate()` die Tage zählt. Bei Gleichstand entscheidet zuerst `due`, dann die Kartenreihenfolge. So zeigen „Heute“ und die Lernseite immer dieselben Karten.
- **Pause:** Neue Karten gibt es nur, wenn heute keine fällige Karte über das Limit hinaus wartet. An einem Tag, an dem weitere Wiederholungen freigeschaltet wurden, bleiben neue Karten bis zum Tagesende pausiert, auch wenn danach nichts mehr wartet. Der Knopf verspricht nur Wiederholungen. *(nach dem Review ergänzt, PR #147)*
- **Weitere Wiederholungen:** Ist das Limit erreicht und warten noch Karten, zeigt „Heute“ den Text „Für heute bist du fertig. N Karten warten.“ und einen Knopf „Weitere 10 Karten wiederholen“. Er erhöht das heutige Limit um 10. Gespeichert wird das wie bei den Extrakarten: Die neuen Spalten `extra_review_day` und `extra_review_count` kommen in `user`, mit einer additiven Migration. *(meine Entscheidung)*
- **„Mehr Karten“** erscheint nur ohne wartende Karten. `grantExtraNewCards` lehnt mit `not-done` ab, solange Karten warten. Sonst würde die Pause umgangen.
- **Anzeige „Heute“:** „Fällig“ zeigt die Zahl für heute, also höchstens das Limit. Warten darüber hinaus Karten, steht darunter „N weitere Karten warten. Neue Karten pausieren, bis du die wartenden Karten wiederholt hast.“

## Nicht-Ziele

- Gespeicherte Fälligkeiten und die Scheduler-Parameter bleiben unverändert. `rest-dates.ts` spielt `review_log` mit denselben Parametern ab.
- `applyReview` lehnt keine Bewertung über dem Limit ab. Eine offene Sitzung bricht so nicht ab, und mehr zu wiederholen schadet nicht.
- Die Statistik und ihre Prognose bleiben, wie sie sind. Die Prognose kennt nur die Pause an einem Tag mit freigeschalteten Wiederholungen: Dann zählt sie für heute keine neuen Karten mehr. Wartende Karten berücksichtigt sie nicht. *(nach dem Review ergänzt)*
- Kein Schalter, mit dem man das Limit oder die Pause abschaltet.

## Umsetzung (Rahmen für den Plan)

- `buildQueue` in `src/lib/srs/queue.ts` bekommt das Limit, die heute wiederholten Karten und je Karte die Abrufwahrscheinlichkeit. Es liefert `due`, `fresh` und neu `waiting`, die Zahl der wartenden Karten.
- Die Abrufwahrscheinlichkeit kommt als Funktion aus `src/lib/srs/fsrs.ts`, mit demselben Scheduler wie `rate()`.
- `queueFromRows` und `loadQueue` brauchen dafür `stability`, `lastReview` und die heute wiederholten Karten. Die anderen Aufrufer (`grantExtraNewCards`, `loadStatsData`) liefern die nötigen Spalten mit.
- Die Texte kommen in `de.ts` und `en.ts`.
- Tests zuerst, besonders für Limit, Tagesgedächtnis, „Nochmal“, Pause, Reihenfolge und die Freigabe weiterer Wiederholungen.
