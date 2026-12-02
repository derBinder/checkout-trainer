# Nur schwierige Karten üben

Issue #129. Kurzer Entwurf, vom Auftraggeber am 02.12.2026 freigegeben.

## Warum

Die Statistik zeigt die schwierigsten Reste, aber man kann sie nur ansehen. Wer genau die Karten, die ihm schwerfallen, außerhalb des Lernplans drillen will, braucht dafür eine Auswahl auf der Übungsseite.

## Entscheidungen

- **Platz:** ein Schalter „Nur schwierige Karten“ unter „Kartenart“, nur bei der Übung „Wege“. Er kombiniert sich mit Bereich und Kartenart, etwa nur schwierige Fehlwürfe in 61–80. Die Chip-Reihen bleiben unverändert.
- **Schwierig** ist eine Karte, die der Nutzer in den letzten 30 Tagen beim Lernen mindestens einmal mit „Nochmal“ bewertet hat. Das gilt je Karte, nicht je Rest. Die 30 Tage zählen ab dem Beginn des Berliner Tages vor 30 Tagen (Entscheidung von Claude).
- Eine Karte fällt von selbst heraus, wenn sie 30 Tage lang kein „Nochmal“ mehr bekommt. Üben ändert den Lernstand weiterhin nicht.
- Eine zweite Zeile im Schalter nennt, wie viele angebotene Karten schwierig sind, über alle Bereiche und Kartenarten. Bei 0 sagt sie das. Passt bei eingeschaltetem Schalter keine Karte, ist „Los“ gesperrt. Gibt es schwierige Karten nur außerhalb der Auswahl, heißt es „Zu dieser Auswahl gibt es keine schwierigen Karten. Erweitere die Auswahl oder schalte „Nur schwierige Karten“ aus.“ Gibt es gar keine, heißt es „Es gibt gerade keine schwierigen Karten. Schalte „Nur schwierige Karten“ aus.“ Ohne Schalter bleibt die bestehende Meldung.
- Die gespeicherte Auswahl bekommt das Feld `hard`, Vorgabe `false`. Ältere gespeicherte Auswahlen gelten weiter mit ausgeschaltetem Schalter.
- Zusatzkarten ausgeschalteter Arten bleiben wie bisher draußen.

## Ansätze

1. **Schalter, der sich mit Bereich und Kartenart kombiniert** (gewählt). Flexibel, Chip-Reihen bleiben, eine Zeile mehr.
2. Fünfte Kartenart „Schwierig“. Kleinste Änderung, ersetzt aber die Kartenart, die Reihe bricht um.
3. Eigene Übung „Schwierig“ neben „Wege“ und „Rechnen“. Ein Tipp, aber ohne Filter, und drei Segmente werden auf kleinen Handys eng.

Für die Definition standen außerdem zur Wahl: FSRS-`difficulty` ab 5 und mindestens ein Lapse. Beide sinken in der Praxis nie wieder, die Menge würde nur wachsen. Lapses verpassen außerdem Karten, die schon beim ersten Mal schwer waren.

## Umsetzung

- `PracticeData` lädt nach `requireActiveUser()` die Karten-IDs mit Bewertung „Nochmal“ seit dem Stichtag aus `review_log` (Index `user_id, reviewed_at` passt) und gibt jeder Karte `hard: boolean` mit. Das bleibt hinter der bestehenden Suspense-Grenze, das Gerüst enthält keine Nutzerdaten.
- `matchesFilter` berücksichtigt `hard`, `parsePracticeSelection` liest es mit Vorgabe `false`.
- Texte in `de.ts` und `en.ts`.

## Nicht enthalten

- Keine Änderung an der Statistik. „Am schwierigsten“ zählt weiter über die ganze Zeit.
- Kein einstellbarer Zeitraum, kein Link von der Statistik zur Übung.

## Abnahme: einfache Bedienung

Vor dem PR läuft die App aus dem Worktree im Browser in Handybreite, angemeldet mit dem Testkonto. Der Schalter wird wie von einem Erstnutzer bedient. Geprüft wird, ob klar ist, was der Schalter tut, was ohne schwierige Karten passiert und wie er mit Bereich und Kartenart zusammenspielt. Ist die Bedienung nicht intuitiv, gilt die Umsetzung als gescheitert und wird vor dem PR korrigiert. Zur Prüfung gehört ein Lauf von `/unslop-ui` über die geänderte Seite und ihre Texte in beiden Sprachen. Was er findet, wird behoben oder im PR begründet. Der PR-Text enthält ein kurzes Urteil zur Bedienbarkeit mit Screenshots.

### Ergebnis (02.12.2026)

Geprüft im Dev-Server aus dem Worktree, 375 × 812, mit einer Kopie der lokalen Datenbank. Der Schalter ist ohne Erklärung verständlich: Beschriftung und Hinweis sagen, was „schwierig“ heißt, und die Statuszeile über „Los“ zeigt sofort, wie viele Karten die Runde hat. Unklar war nur die Meldung ohne passende Karte: „Zu dieser Auswahl gibt es keine Karten.“ verriet nicht, dass der Schalter der Grund ist. Sie heißt bei eingeschaltetem Schalter jetzt „… keine schwierigen Karten.“ Außerdem hat eine laufende Übungsrunde selbst einen Knopf „Nochmal“. Damit niemand glaubt, er mache eine Karte schwierig, sagt der Hinweis „mit „Nochmal“ beim Lernen“. Screenshots liegen in `2026-12-02-schwierige-karten-ueben/`.

`/unslop-ui` (Urteil: leicht) fand eine Stelle: Die Meldung ohne passende schwierige Karte sagte, was los ist, aber nicht, was zu tun ist (U4). Sie nennt jetzt den nächsten Schritt. Gibt es gar keine schwierigen Karten, rät sie nur noch zum Ausschalten, weil eine größere Auswahl dann nichts bringt. Beschriftung und Hinweis des Schalters blieben, weil der Hinweis eine Tatsache nennt, die die Beschriftung nicht zeigt (Zahl und Bedeutung von „schwierig“).
