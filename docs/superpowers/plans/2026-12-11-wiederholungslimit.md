# Tageslimit für Wiederholungen – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Höchstens 20 Wiederholungen am Tag, die wackligsten zuerst. Neue Karten pausieren, solange Karten warten. Auf „Heute“ gibt es einen Knopf „Weitere 10 Wiederholungen“.

**Architektur:** `buildQueue` bekommt das Limit, die heute bewerteten Karten und je Karte die Abrufwahrscheinlichkeit. Es liefert zusätzlich `waiting`. Die Freigabe weiterer Wiederholungen wird wie die Extrakarten in `user` gespeichert, mit Tagesschlüssel und Zähler.

**Technik:** Next.js 16, Drizzle mit PGlite in den Tests, ts-fsrs (klassische API), Vitest und Testing Library

**Entwurf:** `docs/superpowers/specs/2026-12-11-wiederholungslimit-design.md`

## Globale Vorgaben

- `REVIEW_LIMIT = 20` und `EXTRA_REVIEW_STEP = 10`
- Tagesgrenze ist der Berliner Tag (`dayKey`, `dayStart`, `dayEnd` aus `src/lib/time`).
- Alle Texte stehen in `de.ts` und `en.ts`. Keine Emojis, keine Tailwind-Klassen mit freien Werten.
- Gespeicherte Fälligkeiten und die Scheduler-Parameter bleiben unverändert. `applyReview` erzwingt kein Limit.
- Komponententests tragen `// @vitest-environment jsdom` und nutzen user-event.
- Vor jedem Commit laufen `npm run test:coverage`, `npm run typecheck` und `npm run lint`.

## Worauf das Review achten soll

1. **Neu öffnen am selben Tag:** Nach 20 Wiederholungen bringt ein neuer Aufruf von „Heute“ oder „Lernen“ keine weiteren Karten. Test in Task 3.
2. **„Nochmal“-Karte nach dem Neuladen:** Sie bleibt in der Warteschlange und verbraucht keinen zweiten Platz. Test in Task 2.
3. **„Mehr Karten“ während Karten warten:** Die Freigabe lehnt mit `not-done` ab. Test in Task 4.
4. **Tageswechsel:** Eine Freigabe weiterer Wiederholungen von gestern zählt heute nicht. Test in Task 2 (`effectiveReviewLimit`).
5. **Heute eingeführte Karte mit „Nochmal“:** Sie zählt nicht zum Wiederholungslimit und bleibt in der Warteschlange. Test in Task 2.

---

### Task 1: Abrufwahrscheinlichkeit

**Dateien:**

- Ändern: `src/lib/srs/fsrs.ts`
- Test: `src/lib/srs/fsrs.test.ts`

**Schnittstellen:**

- Liefert `export function retrievability(prev: SrsState, now: Date): number`, einen Wert zwischen 0 und 1.

- [ ] **Schritt 1: Fehlschlagende Tests schreiben**

```ts
describe("retrievability", () => {
  it("falls as days pass since the last review", () => {
    const s = rate(null, 3, new Date("2026-11-01T10:00:00Z"));
    const soon = retrievability(s, new Date("2026-11-03T10:00:00Z"));
    const later = retrievability(s, new Date("2026-11-20T10:00:00Z"));
    expect(soon).toBeGreaterThan(later);
    expect(later).toBeGreaterThan(0);
    expect(soon).toBeLessThanOrEqual(1);
  });

  it("is lower for a less stable card after the same days", () => {
    const t0 = new Date("2026-11-01T10:00:00Z");
    const later = new Date("2026-11-10T10:00:00Z");
    expect(retrievability(rate(null, 2, t0), later)).toBeLessThan(retrievability(rate(null, 4, t0), later));
  });
});
```

- [ ] **Schritt 2:** `npx vitest run src/lib/srs/fsrs.test.ts` schlägt fehl, weil `retrievability` fehlt.
- [ ] **Schritt 3:** `retrievability` umsetzen: `scheduler.retrievability(toCard(prev, now), now, false)`. `toCard` rechnet die Berliner Tage wie bei `rate()`. Falls die Bibliothek ohne `format = false` einen String liefert, den Parameter setzen.
- [ ] **Schritt 4:** Der Test läuft durch.
- [ ] **Schritt 5:** Commit `feat: compute recall probability for a card state`

### Task 2: Warteschlange mit Limit, Reihenfolge und Pause

**Dateien:**

- Ändern: `src/lib/srs/queue.ts`
- Test: `src/lib/srs/queue.test.ts`

**Schnittstellen:**

- Liefert:
  - `export const REVIEW_LIMIT = 20`
  - `export type ReviewAllowance = { extraReviewDay: string | null; extraReviewCount: number }`
  - `export function effectiveReviewLimit(a: ReviewAllowance, now: Date): number`, also `REVIEW_LIMIT` plus `extraReviewCount`, wenn `extraReviewDay === dayKey(now)`
  - `buildQueue(input)` mit diesen zusätzlichen Eingaben:
    - `states[i].retrievability: number`
    - `states[i].introducedToday: boolean`
    - `reviewLimit: number`
    - `reviewedToday: ReadonlySet<string>`
  - Rückgabe `{ due: string[]; fresh: string[]; waiting: number }`

Regeln für `buildQueue` laut Entwurf:

- Kandidaten sind wie bisher bekannte Karten mit `due <= dayEnd(now)`.
- Kandidaten in `reviewedToday` kommen immer in `due`.
- Verbraucht sind die Karten in `reviewedToday`, deren State `introducedToday === false` ist. Frei sind `max(0, reviewLimit - verbraucht)` Plätze.
- Die übrigen Kandidaten werden sortiert: `retrievability` aufsteigend, dann `due`, dann Index in `order`. Die ersten freien Plätze kommen in `due`, der Rest zählt als `waiting`.
- `due` ist insgesamt nach demselben Vergleich sortiert.
- `fresh` ist `[]`, wenn `waiting > 0`, sonst wie bisher.

- [ ] **Schritt 1: Fehlschlagende Tests schreiben.** Die bestehenden Tests bekommen die neuen Felder: `retrievability: 0.9`, `introducedToday: false`, `reviewLimit: REVIEW_LIMIT`, `reviewedToday: new Set()`. Der erste Test erwartet zusätzlich `waiting: 0`. Neue Tests mit einer Hilfsfunktion `st(id, r, introducedToday = false)` mit `due` gestern:
  - `"caps reviews and sorts the weakest first"`: drei Karten mit r 0.8, 0.5 und 0.7, `reviewLimit: 2`. Erwartet `due` mit den Karten zu 0.5 und 0.7 und `waiting: 1`.
  - `"breaks ties by due date, then card order"`: gleiche r, unterschiedliches `due`, dann gleiches `due`. Die Reihenfolge folgt `due`, dann `order`.
  - `"counts today's reviews of older cards against the limit"`: `reviewLimit: 2`, `reviewedToday` hat eine ältere Karte, die nicht mehr fällig ist. Erwartet ein Platz.
  - `"keeps a card rated again today without using a second slot"`: Die Karte ist in `reviewedToday` und fällig, `reviewLimit: 1`, eine weitere fällige Karte. Erwartet beide in `due` und `waiting: 0`.
  - `"does not count cards introduced today"`: Die heute eingeführte Karte in `reviewedToday` ist fällig („Nochmal“), `reviewLimit: 1`, eine ältere fällige Karte. Erwartet beide in `due`.
  - `"pauses new cards while reviews wait"`: `waiting > 0` ergibt `fresh: []` trotz Budget.
  - `effectiveReviewLimit`: ohne Freigabe 20, Freigabe heute 30, Freigabe von gestern 20.
- [ ] **Schritt 2:** `npx vitest run src/lib/srs/queue.test.ts` schlägt fehl.
- [ ] **Schritt 3:** Umsetzen in `src/lib/srs/queue.ts`.
- [ ] **Schritt 4:** Der Test läuft durch. `npm run typecheck` zeigt jetzt die Aufrufer, die Task 3 anpasst.
- [ ] **Schritt 5:** Noch kein Commit. Typecheck und Aufrufer folgen in Task 3, dann ein gemeinsamer Commit.

### Task 3: Schema, Migration und Laden der Warteschlange

**Dateien:**

- Ändern: `src/lib/db/schema.ts`, neue Migration unter `drizzle/` per `npm run db:generate`
- Ändern: `src/lib/review/queries.ts`, `src/components/study/study-data.tsx`
- Test: `src/lib/review/review.test.ts`, `src/components/study/study-data.test.tsx`

**Schnittstellen:**

- Verwendet `buildQueue`, `effectiveReviewLimit`, `ReviewAllowance` und `retrievability` aus Task 1 und 2.
- Liefert:
  - `user.extraReviewDay: text("extra_review_day")` und `user.extraReviewCount: integer("extra_review_count").default(0).notNull()`, mit demselben Kommentar wie bei `extraNew*`
  - `QueueRow = typeof cardState.$inferSelect`: `retrievability` braucht die ganze Zeile (`toCard`), alle Aufrufer wählen sie.
  - `queueFromRows(rows, allowance: NewCardAllowance & ReviewAllowance, now, extras, reviewedToday: readonly string[] = [])` liefert zusätzlich `waiting: number`.
  - `loadQueue` liefert zusätzlich `waitingCount: number` und `reviewedToday: string[]`. `study-data.tsx` nutzt dieses `reviewedToday` und ruft `loadReviewedToday` nicht mehr selbst auf.
  - `loadQueueSettings` liest `extraReviewDay` und `extraReviewCount` mit.

- [ ] **Schritt 1: Fehlschlagende Tests in `review.test.ts`**
  - `"loadQueue caps due reviews at 20 and reports the rest as waiting"`: 25 Karten mit `due` gestern einfügen. Erwartet `dueCount: 20`, `waitingCount: 5` und `freshCount: 0`.
  - `"reviews done today use up the limit after a reload"`: 25 fällige Karten, davon 20 per `applyReview` mit Bewertung 3 bewerten. Ein neuer `loadQueue` ergibt `dueCount: 0` und `waitingCount: 5`.
  - `"an extra review allowance for today raises the limit"`: Der Nutzer hat `extraReviewDay = heute` und `extraReviewCount = 10`. Erwartet `dueCount: 25` und `waitingCount: 0`.
  - `loadStatsData` passt weiter zu `loadQueue`, der bestehende Test.
- [ ] **Schritt 2:** Die Tests schlagen fehl.
- [ ] **Schritt 3:** Das Schema ändern und `npm run db:generate` ausführen. Die SQL-Datei prüfen: nur zwei `ADD COLUMN`.
- [ ] **Schritt 4:** `queries.ts` umsetzen. `loadQueue` lädt `loadReviewedToday` parallel. `loadStatsData` wählt die ganze `cardState`-Zeile oder die nötigen Spalten. Den Aufruf in `grant-extra-cards.ts` nur so weit anpassen, dass er kompiliert, das Verhalten folgt in Task 4. `study-data.tsx` auf `queue.reviewedToday` umstellen und den Mock in `study-data.test.tsx` anpassen.
- [ ] **Schritt 5:** `npx vitest run src/lib src/components/study` und `npm run typecheck` laufen durch.
- [ ] **Schritt 6:** Commit `feat: cap daily reviews, weakest first, and pause new cards while reviews wait` mit Task 2 und 3, inklusive Migration.

### Task 4: Freigaben für weitere Wiederholungen und Schutz der Pause

**Dateien:**

- Ändern: `src/app/[lang]/(app)/today/grant-extra-cards.ts`, `src/app/[lang]/(app)/today/actions.ts`
- Neu: `src/app/[lang]/(app)/today/grant-extra-reviews.ts`
- Test: `grant-extra-cards.test.ts`, neu `grant-extra-reviews.test.ts`, `actions.test.ts`

**Schnittstellen:**

- Liefert:
  - `export const EXTRA_REVIEW_STEP = 10`
  - `export type GrantReviewsResult = { ok: true } | { ok: false; reason: "inactive" | "not-done" | "none-waiting" }`
  - `export async function grantExtraReviews(db: Db, userId: unknown, now: Date): Promise<GrantReviewsResult>`, nach dem Muster von `grantExtraNewCards`: Zeilensperre auf `user`, Lernstände und heute bewertete Karten in derselben Transaktion lesen, `queueFromRows`.
    - `due.length + fresh.length > 0` ergibt `not-done`.
    - `waiting === 0` ergibt `none-waiting`.
    - Sonst `extraReviewDay = dayKey(now)` und `extraReviewCount` = Stand von heute (oder 0) + 10.
  - Server Action `learnMoreReviews(): Promise<MoreReviewsState>` in `actions.ts`, aufgebaut wie `learnMoreCards`. `MoreReviewsState = Extract<GrantReviewsResult, { ok: false }> | { ok: false; reason: "auth" } | null`.
  - `grantExtraNewCards` lehnt mit `not-done` ab, wenn `waiting > 0`.

- [ ] **Schritt 1: Fehlschlagende Tests**
  - `grant-extra-cards.test.ts`: `"refuses while reviews wait beyond today's limit"`. 20 von 25 fälligen Karten bewerten. Erwartet `{ ok: false, reason: "not-done" }`.
  - `grant-extra-reviews.test.ts`:
    - Mit offenen Karten ergibt sich `not-done`.
    - Ohne wartende Karten ergibt sich `none-waiting`.
    - Bei wartenden Karten ergibt sich `ok`, danach liefert `loadQueue` 10 weitere Karten.
    - Zweimal am selben Tag ergibt `extraReviewCount` 20.
    - Eine Freigabe von gestern wird ersetzt und ergibt 10.
    - Ein inaktiver Nutzer ergibt `inactive`.
  - `actions.test.ts`: `learnMoreReviews` ohne Sitzung ergibt `auth`, mit Erfolg folgt die Weiterleitung zur Lernseite. Nach dem Muster der bestehenden Tests für `learnMoreCards`.
- [ ] **Schritt 2:** Die Tests schlagen fehl.
- [ ] **Schritt 3:** Umsetzen.
- [ ] **Schritt 4:** `npx vitest run "src/app/[lang]/(app)/today"` läuft durch.
- [ ] **Schritt 5:** Commit `feat: let users unlock ten more reviews for today`

### Task 5: Heute-Seite und Texte

**Dateien:**

- Ändern: `src/i18n/dictionaries/de.ts`, `src/i18n/dictionaries/en.ts`, `src/components/today/today-data.tsx`, `src/components/today/more-cards-button.tsx`
- Test: `src/components/today/today-data.test.tsx`, `src/components/today/more-cards-button.test.tsx`

**Schnittstellen:**

- Verwendet `loadQueue().waitingCount` aus Task 3 und `learnMoreReviews` aus Task 4.
- Liefert diese Texte in `today`:

| Schlüssel                 | de                                                                                                                                             | en                                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `waiting(n)`              | n = 1: „1 weitere Karte wartet. Neue Karten pausieren, bis der Rückstau abgebaut ist.“, sonst „n weitere Karten warten. Neue Karten pausieren, bis der Rückstau abgebaut ist.“ | „1 more card is waiting. New cards are paused until the backlog is cleared.“ / „n more cards are waiting. …“                |
| `doneWaiting(n)`          | „Für heute geschafft. 1 Karte wartet.“ / „Für heute geschafft. n Karten warten.“                                                                 | „Done for today. 1 card is waiting.“ / „Done for today. n cards are waiting.“                                              |
| `moreReviews`             | „Weitere 10 Wiederholungen“                                                                                                                     | „10 more reviews“                                                                                                          |
| `moreCardsErrors.noneWaiting` | „Es warten keine Karten mehr. Lade die Seite neu.“                                                                                          | „No cards are waiting anymore. Reload the page.“                                                                            |

- `MoreCardsButton` bekommt die Eigenschaft `kind: "cards" | "reviews"`, Standard `"cards"`. Sie wählt Server Action, Beschriftung und mit `none-waiting` die zusätzliche Fehlermeldung.

Anzeige auf „Heute“:

- **Fällige oder neue Karten vorhanden:** Die Zahlen bleiben wie bisher. Bei `waitingCount > 0` folgt darunter `waiting(n)` in `text-sm text-muted-foreground`.
- **Nichts offen, aber Karten warten:** `doneWaiting(n)` an der Stelle von `done`, dazu `<MoreCardsButton kind="reviews" />`. Den Knopf „Mehr Karten“ gibt es dann nicht.
- **Nichts offen und nichts wartet:** wie bisher.

- [ ] **Schritt 1: Fehlschlagende Tests in `today-data.test.tsx`.** Den Mock von `actions` um `learnMoreReviews` ergänzen.
  - `"shows how many cards wait beyond today's limit"`: dueCount 20, waitingCount 5. Der Text „5 weitere Karten warten. …“ ist sichtbar.
  - `"offers ten more reviews once today's limit is done"`: dueCount 0, freshCount 0, waitingCount 5. „Für heute geschafft. 5 Karten warten.“ und der Knopf „Weitere 10 Wiederholungen“ sind sichtbar, „Weitere 5 Karten lernen“ nicht.
  - Englisch: `doneWaiting(1)` ergibt „Done for today. 1 card is waiting.“
  - `more-cards-button.test.tsx`: `kind="reviews"` ruft `learnMoreReviews` auf und zeigt bei `none-waiting` die Meldung.
- [ ] **Schritt 2:** Die Tests schlagen fehl.
- [ ] **Schritt 3:** Umsetzen.
- [ ] **Schritt 4:** `npm run test:coverage`, `npm run typecheck`, `npm run lint` und `npm run format:check` laufen durch, ebenso `no-hardcoded-text.test.ts`.
- [ ] **Schritt 5:** Commit `feat: show waiting reviews and offer more on Today`

### Task 6: Abschluss

- [ ] `npm run build` läuft durch.
- [ ] Push, PR nach `develop` mit Titel `feat: cap daily reviews and pause new cards while a backlog waits`. Der Text nennt die Änderung, die Prüfung, die Migration (zwei Spalten in `user`) und `Refs #146`.
- [ ] Code-Review und Browser-Test in einer eigenen Session (siehe Übergabe im Chat).
