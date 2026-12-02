# Statistik: Verlauf je Tag

Entwurf zu Issue #130.

## Ziel und Grund

Der Auftraggeber lernt täglich am Handy und will seinen Fortschritt sehen. Die Statistik zeigt heute nur den aktuellen Stand: Serie, Zähler je Lernstand, Prognose, das Raster der Reste und die fünf schwierigsten Reste. Wie das Lernen über die Zeit lief, zeigt sie nicht. Der Verlauf beantwortet zwei Fragen:

1. Wie viel wurde an jedem Tag gelernt?
2. Mit welchem Ergebnis wurde bewertet (Nochmal, Schwer, Gut, Leicht)?

## Ziele

- Ein neuer Bereich „Verlauf“ im Tab Statistik zeigt die letzten 30 Tage als gestapelte Balken: Die Höhe zeigt die Zahl der Bewertungen an dem Tag, die Farben zeigen die Ergebnisse.

## Nicht-Ziele

- Keine Bewertungen im Rest-Sheet. Das Issue schlug vor, im Sheet eines Rests die Bewertungen je Karte zu zeigen. Der Auftraggeber braucht das nicht („auf der einzelnen checkout karte brauche ich keine bewertung“). Das Rest-Sheet bleibt unverändert.
- Kein neuer Eintrag in der Hauptnavigation.
- Üben zählt nicht mit. Übungsrunden werden nicht je Karte gespeichert, das bräuchte eine Migration. Das wäre eine eigene Änderung.
- Kein wählbarer Zeitraum, keine Liste aller Karten.
- Keine Diagramm-Bibliothek.

## Anti-Ziele

- **Die Umsetzung ist gescheitert, wenn die Bedienung nicht intuitiv ist.** Wortlaut des Auftraggebers: „prüfe nach den frontendanpassungen die app im browser und bewerte die usability und das UI/UX und prüfe auch auf einfache bedienung der neuen features. die implementierung ist gescheitert, wenn die bedienung nicht intuitiv ist“. Siehe Abnahme.
- Die Seite „Stand“ wird nicht länger oder langsamer. Sie bekommt nur die Segmentleiste.

## Ansätze

Für den Umschalter „Stand | Verlauf“ standen drei Wege zur Wahl:

1. **Eigene Unterseite `/stats/history` (gewählt).** Zwei Links als Segmentleiste. Jede Ansicht hat eigenes Gerüst, Skeleton und Lader. Die Adresse bleibt beim Neuladen erhalten, der Zurück-Knopf funktioniert. Anmeldeprüfung (`isProtectedPath`) und aktiver Tab in `AppNav` erkennen Unterpfade schon heute.
2. **Eine Seite mit `?view=history`.** Gleich schnell, aber `searchParams` erschweren mit Cache Components das sofort vorgerenderte Gerüst, ohne Gewinn gegenüber 1.
3. **Beide Ansichten in einer Seite, im Browser umgeschaltet.** Sofortiger Wechsel, aber die Seite lädt immer beide Datensätze, und die Ansicht hat keine eigene Adresse.

Der Auftraggeber hat Weg 1 gewählt.

Für den Verlauf standen gestapelte Balken je Tag (gewählt), Balken nur mit der Menge plus ein Anteilsstreifen für den Zeitraum, oder der Verlauf oben auf der einen Seite ohne Umschalter zur Wahl. Die Mockups liegen unter `.superpowers/brainstorm/` (nicht committet).

## Festlegungen des Auftraggebers

- Umschalter „Stand | Verlauf“ unter dem Titel, eigene Unterseite `/stats/history`.
- Verlauf: ein gestapelter Balken je Tag für die letzten 30 Tage, nach Ergebnis eingefärbt. Summe für den Zeitraum.
- Es zählen nur Bewertungen beim Lernen.
- Keine Bewertungen im Rest-Sheet.
- Vor dem PR Prüfung mit `/unslop-ui` und Prüfung der Bedienung im Browser (siehe Abnahme).

## Aufbau der Ansichten

### Kopf beider Ansichten

```
Statistik                       [12 Tage]
[  Stand  |  Verlauf  ]
```

- Titelzeile mit Serien-Schildchen wie heute, auf beiden Seiten gleich, damit der Wechsel wie zwei Reiter wirkt.
- Darunter die Segmentleiste. Sie hat dieselbe Form wie „Wege | Rechnen“ auf der Übungsseite (`SEGMENT_BAR`, `SEGMENT_HEIGHT` in `practice-parts.tsx`). Zwei `Link`s in einem `nav` mit Beschriftung, der aktive trägt `aria-current="page"`. Sie gehört ins Gerüst, sie zeigt keine Nutzerdaten.

### Verlauf

```
486                      24
Bewertungen in 30 Tagen  Lerntage

Di., 2. Dezember: 23 Bewertungen
3 Nochmal, 2 Schwer, 15 Gut, 3 Leicht

▁▃▅ ▇▆▃▂ ▅▇█▆ … ▆█       (30 Balken)
2. Nov.                         heute

■ Nochmal 71  ■ Schwer 65  ■ Gut 313  ■ Leicht 68
Üben zählt nicht mit.
```

- Zwei Kennzahlen: Bewertungen in 30 Tagen und Lerntage (Tage mit mindestens einer Bewertung).
- Je Tag ein Balken, ältester links, heute rechts. Der Balken von heute wird nicht hervorgehoben (Wunsch des Auftraggebers). Die Höhe ist relativ zum höchsten Tag im Zeitraum. Tage ohne Bewertung bleiben leer.
- Stapelung von unten nach oben: Nochmal, Schwer, Gut, Leicht (wie im abgenommenen Mockup).
- Achse: Datum des ersten Tags links, „heute“ rechts.
- Legende mit der Summe je Ergebnis im Zeitraum. Direkte Beschriftung geht bei 30 schmalen Balken nicht, deshalb eine Legende.
- Die Zeile „Üben zählt nicht mit.“ unter der Legende. Sie bleibt, weil ein täglicher Nutzer sonst sucht, warum seine Übungsrunden fehlen.
- Eine Zeile über dem Diagramm nennt einen Tag mit Datum und Zahlen. Anfangs ist das heute, ohne Rahmen um einen Balken. Ein Tipp auf einen Balken wählt diesen Tag und rahmt ihn ein. Die Balken sind dafür Knöpfe mit Beschriftung für Screenreader („2. Dezember: 23 Bewertungen, 3 Nochmal, …“, ohne Bewertung „2. Dezember: keine Bewertung“). Begründung: Das Diagramm soll ohne Erklärung lesbar sein, auch welcher Balken welcher Tag ist (Abnahme). Das ist Claudes Festlegung, nicht vom Auftraggeber.
- Hat der Nutzer in den 30 Tagen nichts bewertet, steht statt des Diagramms ein kurzer Text.

## Farben

Die App kennt Schwarz, Weiß und Gelb, Rot nur für Fehler und Löschen. Rot für „Nochmal“ folgt der Markierung der schwierigsten Reste (`--level-weak`). Neue Tokens unter `@theme` in `globals.css`, hell und dunkel:

- `--rating-again`: wie `--destructive`
- `--rating-hard`: Grau, wie `--input`
- `--rating-good`: wie `--accent`
- `--rating-easy`: wie `--foreground`

Gelb erreicht auf Weiß nur etwa 1,4 : 1. Als Fläche folgt es der Regel der App: Die gelben Zellen „im Lernen“ im Raster stehen ebenso ohne Rand auf Weiß, und Gelb steht im Balken neben Grau, Rot und Schwarz. Als Schrift auf Weiß kommt Gelb nie vor. Die Farben allein tragen die Bedeutung nicht: Legende und Tageszeile nennen die Ergebnisse in Worten (Festlegung von Claude).

Die Farben gleichen denen der Lernstände (Gelb „im Lernen“, Schwarz „sicher“, Rot „schwierig“), mit anderer Bedeutung. Auf der Verlaufsseite steht kein Lernstand, deshalb ist das hinnehmbar. Die Prüfung der Bedienung achtet darauf.

## Daten

- Tage sind Berliner Tage wie bei der Serie (`dayKey`, `dayStart` in `src/lib/time.ts`). Der Zeitraum sind heute und die 29 Tage davor. Zeitumstellungen dürfen keinen Tag doppeln oder auslassen.
- Gezählt wird jede Bewertung. Wird eine Karte nach „Nochmal“ am selben Tag erneut bewertet, zählt sie zweimal.
- Neuer Lader `loadHistoryData(db, user, now)` in `src/lib/review/queries.ts`. Er lädt die Bewertungen des Nutzers ab dem Beginn des ersten Tags (Index `review_log_user_reviewed_idx`) und die Serientage für das Schildchen. Eine reine Funktion (etwa `dailyRatings`) in `src/lib/` macht daraus 30 Einträge `{ day, counts }`, auch für leere Tage.
- Cache Components: Lader rufen zuerst `requireActiveUser()` auf, danach `new Date()` und die Abfragen. Nichts wird gecacht. `React.cache` teilt eine Abfrage innerhalb einer Anfrage zwischen Schildchen und Verlauf. Das Gerüst enthält keine Nutzerdaten.
- Keine Migration. Nur `applyReview` schreibt in `review_log`, Übungsrunden kommen dort nicht hinein.

## Dateien (Vorschlag, dem Umsetzer überlassen)

- `src/app/[lang]/(app)/stats/history/page.tsx`: neue Seite, `generateMetadata` liefert nur `{ title }`.
- `src/app/[lang]/(app)/stats/page.tsx`: bekommt die Segmentleiste.
- `src/components/stats/`: Segmentleiste (`stats-parts`), Datenbaustein des Verlaufs (`*-data`), Skeleton (`*-skeleton`), Diagramm als Client-Baustein wegen der Tagesauswahl.
- `src/i18n/dictionaries/de.ts` und `en.ts`: alle neuen Texte. Konfliktgefahr mit #129, das dieselben Dateien ändert.
- `src/app/globals.css`: Farb-Tokens. Höhen der Balken kommen aus den Daten, als `style` und nicht als Tailwind-Klasse mit freiem Wert.

## Tests (zuerst schreiben)

- Reine Logik: 30 Tage mit leeren Tagen, Grenze um Berliner Mitternacht, Zeitumstellung, nur Bewertungen im Zeitraum, Summen je Ergebnis, Lerntage.
- Lader mit PGlite: nur eigene Bewertungen, nur der Zeitraum.
- `loaders-guard.test.ts`: Der neue Datenbaustein fragt ohne Zugriff nichts ab.
- Komponenten mit Testing Library: Segmentleiste (`aria-current`, Links beider Sprachen), Diagramm (Beschriftungen, Tagesauswahl per Tipp, leerer Zeitraum), Skeleton.
- `no-hardcoded-text.test.ts` und `bundle-split.test.ts` bleiben grün. Die Abdeckung bleibt über den Schwellen.

## Abnahme

- Alle Prüfungen grün: `test:coverage`, `typecheck`, `lint`.
- **Prüfung mit `/unslop-ui`** (Wunsch des Auftraggebers: „bei der prüfung der usability soll auch mit /unslop-ui geprüft werden“) als Teil der Prüfung der Bedienung. Sie läuft über beide Ansichten, das Diagramm und ihre Texte in beiden Sprachen. Das Rest-Sheet ändert sich nicht und ist deshalb nicht dabei. Gefundene Mängel werden vor dem PR behoben. Bleibt ein Fund bestehen, nennt der PR-Text den Grund. Beim Diagramm (Titel, Legende, Hilfslinien) wiegt die Lesbarkeit ohne Erklärung schwerer als das Weglassen.
- **Prüfung der Bedienung vor dem PR:** Dev-Server aus dem Worktree, Anmeldung mit dem Testkonto, Lernverlauf über mehrere Tage anlegen. Dann in Handybreite (375 px), hell und dunkel, so bedienen wie jemand, der die Funktionen zum ersten Mal sieht:
  - Ist der Umschalter leicht zu finden und klar, wo man gerade ist?
  - Ist das Diagramm ohne Erklärung lesbar: Farben, welcher Balken welcher Tag ist, Summen?
  - Ist etwas nicht eingängig, wird es vor dem PR behoben.
- Ein kurzes Urteil zur Bedienung mit Screenshots kommt in den PR-Text.
- Die PR-Nummer geht an die Sitzung des Auftraggebers, die danach selbst im Browser prüft.
