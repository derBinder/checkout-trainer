# Nur schwierige Karten üben – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Schalter „Nur schwierige Karten“ auf der Übungsseite, der die Runde auf Karten mit „Nochmal“ in den letzten 30 Tagen beschränkt.

**Architecture:** Der Datenbaustein `PracticeData` lädt nach der Zugriffsprüfung die Karten-IDs mit „Nochmal“ seit dem Stichtag und gibt jeder Karte `hard` mit. Filter und gespeicherte Auswahl bekommen das Feld `hard`. Die Auswahlseite zeigt den Schalter mit der Zahl der schwierigen Karten.

**Tech Stack:** Next.js 16, Drizzle mit PGlite in Tests, Vitest, Testing Library, Base-UI-Switch aus `src/components/ui/switch.tsx`.

**Spec:** `docs/superpowers/specs/2026-12-02-schwierige-karten-ueben-design.md`

## Global Constraints

- „Schwierig“: Bewertung 1 („Nochmal“) in `review_log` in den letzten 30 Berliner Tagen einschließlich heute, je Karte.
- Vorgabe des Schalters `false`; ältere gespeicherte Auswahlen ohne `hard` bleiben gültig.
- Schalter nur bei der Übung „Wege“.
- Alle Texte in `de.ts` und `en.ts`, keine harten Texte, keine Tailwind-Klassen mit eckigen Klammern.
- Nutzerdaten nur hinter Suspense; das Skeleton enthält keine Zahlen.
- Tests zuerst; vor jedem Commit `npm run test:coverage`, `npm run typecheck`, `npm run lint`.

## Review Focus

- Schalter an, keine schwierige Karte: Hinweis sagt das, Status „Zu dieser Auswahl gibt es keine schwierigen Karten.“, „Los“ gesperrt (Task 4).
- Schalter an, aber schwierige Karten nur außerhalb des Bereichs oder der Kartenart: dieselbe Meldung (Task 2, Task 4).
- „Nochmal“ genau am Stichtag um 00:00 Berliner Zeit zählt, eine Sekunde davor nicht; auch über die Zeitumstellung (Task 1).
- Gespeicherte Auswahl mit `hard: "ja"` oder ohne Feld: Schalter aus (Task 3).
- Andere Konten: „Nochmal“ eines anderen Nutzers macht keine Karte schwierig (Task 1).

---

### Task 1: Schwierige Karten laden

**Files:**
- Create: `src/lib/practice/hard-cards.ts`
- Test: `src/lib/practice/hard-cards.test.ts`

**Interfaces:**
- Produces: `HARD_DAYS = 30`, `hardSince(now: Date): Date`, `loadHardCardIds(db: Db, userId: string, now: Date): Promise<Set<string>>`

- [ ] Test `hardSince`: `2026-12-02T10:00:00Z` → `2026-11-03T00:00:00+01:00`; über die Zeitumstellung `2026-04-15T10:00:00Z` → `2026-03-17T00:00:00+01:00`; um 00:30 Berliner Zeit bleibt der Stichtag der 29. Tag davor.
- [ ] Test `loadHardCardIds` mit `createTestDb()`: Nutzer u1, u2; Logs u1 `r-60` Bewertung 1 am Stichtag 00:00 (drin), `r-61` Bewertung 1 eine Sekunde vor dem Stichtag (draußen), `r-62` Bewertung 2 heute (draußen), `r-63` zweimal Bewertung 1 (einmal drin); u2 `r-64` Bewertung 1 heute (bei u1 draußen). Erwartung `new Set(["r-60", "r-63"])`.
- [ ] Tests laufen rot, dann umsetzen: `hardSince` nimmt Mittag des heutigen Berliner Tages minus 29 × 24 h und davon `dayStart` (Mittag liegt bei jeder Zeitumstellung im richtigen Tag). `loadHardCardIds` per `selectDistinct({ cardId })` mit `userId`, `rating = 1`, `reviewedAt >= hardSince(now)`.
- [ ] Tests grün, Commit `feat: load the cards rated Again in the last 30 days`.

### Task 2: Filter

**Files:** Modify `src/lib/practice/filter.ts`, Test `src/lib/practice/filter.test.ts`

**Interfaces:**
- Produces: `PracticeFilter = { ranges; kind; hard: boolean }`; `matchesFilter(card: { rest: number; groups: readonly PracticeGroup[]; hard: boolean }, filter)`

- [ ] Test: mit `hard: true` passt nur eine Karte mit `hard: true`, die auch Bereich und Kartenart trifft; mit `hard: false` passen schwierige und andere Karten wie bisher. Bestehende Tests bekommen `hard: false`.
- [ ] Rot, umsetzen, grün. Commit mit Task 3.

### Task 3: Gespeicherte Auswahl

**Files:** Modify `src/lib/practice/selection.ts`, Test `src/lib/practice/selection.test.ts`

**Interfaces:**
- Produces: `PracticeSelection = { exercise; ranges; kind; hard: boolean }`, `DEFAULT_SELECTION.hard === false`

- [ ] Test: Vorauswahl hat `hard: false`; `{…, hard: true}` bleibt `true`; fehlendes Feld und `hard: "ja"` werden `false`.
- [ ] Rot, umsetzen (`hard: hard === true`), grün. Commit `feat: filter practice rounds by hard cards`.

### Task 4: Auswahlseite, Daten und Texte

**Files:**
- Modify: `src/components/practice/practice-select.tsx`, `practice-select.test.tsx`, `practice-data.tsx`, `practice-data.test.tsx`, `practice-host.tsx`, `practice-parts.tsx`, `practice-skeleton.tsx`, `src/i18n/dictionaries/de.ts`, `en.ts`

**Interfaces:**
- Consumes: Task 1 bis 3.
- Produces: `PracticeCard` mit `hard: boolean`; Texte `practice.hardOnly` und `practice.hardHint(n: number)`.

Texte:
- de `hardOnly: "Nur schwierige Karten"`, `hardHint`: 0 → „Keine Karte mit „Nochmal“ beim Lernen, letzte 30 Tage“, 1 → „1 Karte mit „Nochmal“ beim Lernen, letzte 30 Tage“, n entsprechend.
- en `hardOnly: "Only hard cards"`, `hardHint`: „No card rated Again while studying, last 30 days“, 1 und n entsprechend.

- [ ] Test `PracticeData`: Mock von `@/lib/practice/hard-cards` liefert `Set(["t-125"])`; Karte `t-125` hat `hard: true`, andere `false`; Aufrufreihenfolge beginnt mit `auth`.
- [ ] Tests `PracticeSelect` (Rolle `switch`, Name „Nur schwierige Karten“): nur bei „Wege“ sichtbar; Hinweis nennt die Zahl schwierigen Karten über alle angebotenen Karten; Umlegen speichert `hard: true` und der Status zeigt die Zahl der passenden schwierigen Karten; mit Kartenart oder Bereich ohne schwierige Karte „Zu dieser Auswahl gibt es keine schwierigen Karten.“ und „Los“ gesperrt; ohne schwierige Karte Hinweis „Keine Karte …“ und Status „Zu dieser Auswahl gibt es keine schwierigen Karten.“. Ein Test auf Englisch für den Hinweis.
- [ ] Rot, umsetzen: Zeile mit `Switch` wie in `extra-cards-form.tsx` (Label, Hinweis per `aria-describedby`) unter „Kartenart“; Zeilen-Klassen in `practice-parts.tsx`; im Skeleton eine Zeile mit echter Beschriftung und Skeleton statt Hinweis und Schalter. `PracticeData` ruft nach `requireActiveUser()` `new Date()` und lädt Zusatzkarten und schwierige Karten parallel.
- [ ] Grün, dazu `npm run test:coverage`, `typecheck`, `lint`. Commit `feat: practice only the hard cards`.

### Task 5: Bedienbarkeit im Browser

- [ ] Dev-Server aus dem Worktree, Anmeldung mit dem Testkonto, Handybreite. Im Testkonto Bewertungen „Nochmal“ vorhanden oder über eine Lernsitzung erzeugen.
- [ ] Wie ein Erstnutzer prüfen: Ist klar, was der Schalter tut? Was passiert ohne schwierige Karten? Wie wirkt er mit Bereich und Kartenart? Unklares vor dem PR beheben.
- [ ] Screenshots und Urteil für den PR-Text festhalten.
