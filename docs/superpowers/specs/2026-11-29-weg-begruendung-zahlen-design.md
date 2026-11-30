# Der echte Grund, wenn die Rangfolge für die Eingabe spricht

Refs #93

## Ziel

Rund 2.100 Wege, die aufgehen, bekamen nur den Hinweis „Der Checkout stimmt, empfohlen ist ein anderer Weg“. Beispiel des Auftraggebers: Rest 64 mit zwei Darts, T16 · D8 statt T14 · D11. Die App nennt jetzt den Punkt, in dem der beste Weg gewinnt, mit den Zahlen der Karte.

Der Grund: `2026-11-28-weg-begruendung-design.md` nimmt das erste Kriterium der Rangfolge mit Unterschied. Spricht es für die Eingabe (D8 lässt sich öfter halbieren als D11), wurden spätere Kriterien nicht mehr angesehen, obwohl der beste Weg dort oft gewinnt.

- Ziele: ein echter Grund für möglichst viele dieser Wege. Dieselbe konkrete Form für den schon vorhandenen Grund „Single statt Triple lässt kein Finish“.
- Keine Ziele: eine Änderung der Rangfolge, der Referenztabelle oder der Karten.
- Fehlschlag, auch wenn es technisch läuft: Ein Grund nennt einen Punkt, in dem der beste Weg gar nicht gewinnt.

## Wege

- **Nach dem ersten Kriterium weitere Punkte prüfen.** Gewählt vom Auftraggeber. Die Rangfolge bleibt, wie sie ist.
- **Die Rangfolge umstellen, damit sie zur Tabelle passt.** Verworfen. Das ändert die Karten bis Rest 40 und die Stellwürfe.
- **Gründe von Hand je Karte pflegen.** Verworfen, 150 Karten sind betroffen.

## Gründe

Geprüft wird in dieser Reihenfolge, wenn das erste Kriterium nicht gegen die Eingabe spricht. Die Reihenfolge und die Texte sind Festlegungen von Claude.

| Punkt                                                                                 | Wege                                | Text                                                 |
| ------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| Die Eingabe ist der Weg, der nach dem Single eines Triples des besten Wegs bleibt     | 46                                  | „T16 lässt D4, das Single lässt D20“                 |
| Ein Doppel, Bull oder 25 als Stelldart                                                | 1.254                               | „D3 ist als Stelldart schwer zu treffen“             |
| Nach dem Single statt Triple bleibt beim besten Weg ein Finish, bei der Eingabe nicht | 987 mit dem schon vorhandenen Grund | „Nach S14 bleibt Bull, nach S16 kein Finish“         |
| Der beste Weg braucht weniger Triples                                                 | 45 mit dem schon vorhandenen Grund  | „Braucht mehr Triples“                               |
| Bull allein statt Single und Doppel                                                   | 3                                   | „Bull lässt sich nicht halbieren, D20 schon“         |
| Der beste Weg gewinnt in keinem Punkt                                                 | 232                                 | „Der Checkout stimmt, empfohlen ist ein anderer Weg“ |

Einzelheiten zum Single statt Triple:

- Bleibt nach dem Single des besten Wegs ein Rest für einen Dart, steht das Doppel: „bleibt Bull“. Sonst steht „bleibt Rest 80“.
- Hat der beste Weg kein Triple, oder ist es dasselbe Single wie bei der Eingabe, steht nur „Nach S5 bleibt kein Finish“.

Die 232 übrigen Wege bleiben ohne Grund, etwa Rest 46 mit S14 · D16 statt S6 · D20. Dort steckt wahrscheinlich das Zielen zwischen zwei Feldern dahinter. Das prüft die App für eingegebene Wege nicht.

## Technik

- `scoring.ts`: `tripleMisses` liefert je Triple, was nach dem Single bleibt und ob es sich noch checken lässt. Dieselbe Regel wie `unsavedTriples`.
- `judge.ts`: `routeWhy` ersetzt `routeReason` und gibt zum Grund die Zahlen mit (`miss`, `field`, `cover`).
- Wörterbücher: neue Texte in Deutsch und Englisch. Keine Änderung an der Oberfläche, keine Migration.

## Tests

- Je Punkt ein Beispiel in `judge.test.ts`, darunter das Beispiel des Auftraggebers.
- Die Durchzählung je Karte prüft, dass der genannte Punkt wirklich für den besten Weg spricht.
- Höchstens 300 Wege bleiben ohne Grund.
