# Statistik-Verlauf Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ein Umschalter „Stand | Verlauf“ im Tab Statistik und eine neue Seite `/stats/history` mit gestapelten Balken der Bewertungen je Berliner Tag der letzten 30 Tage.

**Architecture:** Reine Logik `src/lib/history.ts` zählt Bewertungen je Tag. Ein neuer Lader `loadHistoryData` holt nur die Bewertungen des Zeitraums. Die Seite `/stats/history` folgt dem Muster der Statistik: Gerüst ohne Daten, Datenbausteine hinter Suspense, Skeleton. Das Diagramm ist ein kleiner Client-Baustein wegen der Tagesauswahl.

**Tech Stack:** Next.js 16 (App Router, Cache Components), React, Drizzle mit PGlite in Tests, Vitest, Testing Library, Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-02-statistik-verlauf-design.md`

## Global Constraints

- Keine Migration, keine neue Abhängigkeit, keine Diagramm-Bibliothek.
- Alle Texte in `src/i18n/dictionaries/de.ts` und `en.ts`, keine Emojis.
- Keine Tailwind-Klassen mit freien Werten. Fehlende Werte als Token unter `@theme` in `src/app/globals.css`. Balkenhöhen aus Daten als `style`.
- Lader: zuerst `requireActiveUser()`, dann `new Date()`, dann Abfragen. Kein `use cache`, `React.cache` nur innerhalb einer Anfrage.
- Umleitungen nur über `localeRedirectPath()`, Links mit Sprache.
- Tage sind Berliner Tage (`dayKey`, `dayStart`, `dayEnd` aus `src/lib/time.ts`).
- Zeitraum: heute und die 29 Tage davor. Jede Bewertung zählt, auch mehrere derselben Karte am Tag.
- Stapelung von unten: Nochmal, Schwer, Gut, Leicht. Der Balken von heute wird nicht hervorgehoben. Ein Rahmen erscheint nur am angetippten Balken.
- Komponententests: `*.test.tsx`, erste Zeile `// @vitest-environment jsdom`, Testing Library, user-event.
- Vor jedem Commit: `npm run test:coverage`, `npm run typecheck`, `npm run lint`. Commit-Nachrichten englisch, ohne `Closes`.

## Review Focus

1. Zeitumstellung im Zeitraum (25.10.2026): genau 30 verschiedene, lückenlose Tage, kein Tag doppelt. Test in Task 1.
2. Bewertung kurz nach Berliner Mitternacht (UTC noch am Vortag) zählt zum Berliner Tag. Test in Task 1.
3. Heute ohne Bewertung, aber frühere Tage mit: Die Tageszeile sagt „Heute … keine Bewertung“, das Diagramm erscheint. Test in Task 4.
4. 30 Tage ohne jede Bewertung: kein Diagramm (keine Division durch 0), stattdessen der Leertext. Test in Task 4.
5. Englisch: Einzahl und Mehrzahl („1 review“, „2 reviews“), Datum im englischen Format. Test in Task 4.

---

### Task 1: Bewertungen je Tag zählen

**Files:**
- Create: `src/lib/history.ts`
- Test: `src/lib/history.test.ts`

**Interfaces:**
- Produces:
  - `export const HISTORY_DAYS = 30`
  - `export type RatingCounts = [again: number, hard: number, good: number, easy: number]`
  - `export type HistoryDay = { day: string; counts: RatingCounts }` (`day` als `YYYY-MM-DD`)
  - `export type History = { days: HistoryDay[]; totals: RatingCounts; total: number; studyDays: number }`
  - `export function historyStart(now: Date): Date`: erster Augenblick des ältesten Tags im Zeitraum
  - `export function dailyRatings(logs: { rating: number; reviewedAt: Date }[], now: Date): History`

- [ ] **Step 1: Write the failing tests** in `src/lib/history.test.ts`:
  - `liefert 30 Tage, ältester zuerst, heute zuletzt`: `now = new Date("2026-12-02T10:00:00Z")`, keine Bewertungen. `days.length === 30`, `days[0].day === "2026-11-03"`, `days[29].day === "2026-12-02"`, alle `counts` `[0,0,0,0]`, `total === 0`, `studyDays === 0`.
  - `zählt jede Bewertung am Berliner Tag`: Bewertungen `1,3,3,4` am `2026-12-02T08:00Z`, eine `2` am `2026-12-01T23:30:00Z` (Berlin 00:30 am 2.12.). Erwartet `days[29].counts` `[1,1,2,1]`, `days[28].counts` `[0,0,0,0]`, `totals` `[1,1,2,1]`, `total === 5`, `studyDays === 1`.
  - `ignoriert Bewertungen vor dem Zeitraum`: eine Bewertung am `2026-11-02T22:59:59Z` (Berlin 23:59:59 am 2.11.) zählt nicht, eine am `2026-11-02T23:00:00Z` (Berlin 00:00 am 3.11.) zählt auf `days[0]`.
  - `bleibt über die Zeitumstellung lückenlos`: `now = new Date("2026-11-10T10:00:00Z")`. `days.map(d => d.day)` ist `2026-10-12` bis `2026-11-10`, 30 verschiedene Tage, darunter `2026-10-25` genau einmal.
  - `historyStart ist Berliner Mitternacht des ältesten Tags`: `historyStart(new Date("2026-12-02T10:00:00Z")).toISOString() === "2026-11-02T23:00:00.000Z"`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/history.test.ts`
Expected: FAIL, Modul `./history` nicht gefunden.

- [ ] **Step 3: Implement `src/lib/history.ts`.** Die Tage entstehen rückwärts ab `now` mit `new Date(dayStart(d).getTime() - 1)` wie `streakOf` in `src/lib/stats.ts`, nicht mit festen 24 h. Bewertungen außerhalb 1 bis 4 oder außerhalb des Zeitraums werden übergangen.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/history.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/history.ts src/lib/history.test.ts
git commit -m "feat: count study ratings per Berlin day"
```

### Task 2: Lader für den Verlauf

**Files:**
- Modify: `src/lib/review/queries.ts` (neben `loadStatsData`)
- Test: `src/lib/review/review.test.ts` (neuer `describe("loadHistoryData")`, Helfer `addUser` dort)

**Interfaces:**
- Consumes: `historyStart(now)` aus Task 1, `dayEnd`, `loadStreakDays`.
- Produces: `export async function loadHistoryData(db: Db, userId: string, now: Date): Promise<{ logs: { rating: number; reviewedAt: Date }[]; streakDays: string[] }>`

- [ ] **Step 1: Write the failing test** `loads only the user's ratings inside the 30 days`: Zwei Nutzer, Bewertungen direkt per `db.insert(reviewLog)` mit `reviewedAt` `2026-11-02T22:59:59Z` (zu früh), `2026-11-02T23:00:00Z`, `2026-12-02T09:00:00Z` für `u1`, eine für `u2` im Zeitraum, ein `streakDay` `2026-12-01` für `u1`. Mit `now = new Date("2026-12-02T10:00:00Z")` liefert der Lader für `u1` genau die zwei Bewertungen im Zeitraum, nach Zeit sortiert, und `streakDays` `["2026-12-01"]`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/review/review.test.ts -t loadHistoryData`
Expected: FAIL, `loadHistoryData` ist kein Export.

- [ ] **Step 3: Implement `loadHistoryData`**: Abfrage auf `reviewLog` mit `eq(userId)`, `gte(reviewedAt, historyStart(now))`, `lte(reviewedAt, dayEnd(now))`, sortiert nach `reviewedAt`, `id`. Parallel `loadStreakDays`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/review/review.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/review/queries.ts src/lib/review/review.test.ts
git commit -m "feat: load the last 30 days of ratings for the history"
```

### Task 3: Umschalter „Stand | Verlauf“, Route, Texte, Farben

**Files:**
- Modify: `src/i18n/paths.ts` (`ROUTES.statsHistory: "/stats/history"`)
- Modify: `src/i18n/dictionaries/de.ts`, `src/i18n/dictionaries/en.ts`
- Modify: `src/app/globals.css` (Tokens)
- Modify: `src/components/stats/stats-parts.tsx` (Umschalter)
- Modify: `src/app/[lang]/(app)/stats/page.tsx` (Umschalter unter der Titelzeile)
- Test: `src/components/stats/stats-switch.test.tsx`

**Interfaces:**
- Produces:
  - `ROUTES.statsHistory`
  - `export function StatsViewSwitch({ current, locale, t }: { current: "overview" | "history"; locale: Locale; t: Dictionary["stats"] })`: Server-tauglich, ohne Hook, `next/link`.
  - Wörterbuch `stats.views = { label, overview, history }` und `stats.history = { metaTitle, reviews, studyDays, chartLabel, dayLine(date: string, n: number), dayNone(date: string), today(date: string), axisToday, empty, practiceNote }`. Ergebnisnamen kommen aus `study.session.ratings`.
  - Tokens `--color-rating-again|hard|good|easy` (Klassen `bg-rating-again` usw.), hell und dunkel laut Spec, Abschnitt Farben.

Texte (de / en):
- `views.label`: „Ansicht“ / “View”; `views.overview`: „Stand“ / “Overview”; `views.history`: „Verlauf“ / “History”
- `history.metaTitle`: „Verlauf“ / “History”
- `history.reviews`: „Bewertungen in 30 Tagen“ / “reviews in 30 days”
- `history.studyDays`: „Lerntage“ / “study days”
- `history.chartLabel`: „Bewertungen der letzten 30 Tage“ / “Reviews over the last 30 days”
- `history.dayLine(date, n)`: „{date}: 1 Bewertung“ bzw. „{date}: {n} Bewertungen“ / “{date}: 1 review” bzw. “{n} reviews”
- `history.dayNone(date)`: „{date}: keine Bewertung“ / “{date}: no reviews”
- `history.today(date)`: „Heute, {date}“ / “Today, {date}”
- `history.axisToday`: „heute“ / “today”
- `history.empty`: „In den letzten 30 Tagen hast du nichts gelernt.“ / “You haven't studied in the last 30 days.”
- `history.practiceNote`: „Üben zählt nicht mit.“ / “Practice doesn't count.”

- [ ] **Step 1: Write the failing test** `stats-switch.test.tsx`: rendert `StatsViewSwitch` mit `current: "history"`, `locale: "de"`. Erwartet `getByRole("navigation", { name: "Ansicht" })`, Link „Stand“ mit `href="/de/stats"` ohne `aria-current`, Link „Verlauf“ mit `href="/de/stats/history"` und `aria-current="page"`. Zweiter Test mit `locale: "en"`: Links „Overview“ `/en/stats`, „History“ `/en/stats/history`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/stats/stats-switch.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement.** Optik wie die Segmentleiste der Übungsseite: `SEGMENT_BAR` und `SEGMENT_HEIGHT` aus `src/components/practice/practice-parts.tsx` übernehmen (dorthin importieren oder in ein gemeinsames Modul ziehen). Aktiver Link wie das gewählte Segment dort: `bg-accent font-bold text-accent-foreground`, die anderen `text-muted-foreground hover:text-foreground`, `rounded-field`, Fokusring. In `stats/page.tsx` steht der Umschalter direkt unter der Titelzeile, mit `getLocale()`. Tokens: hell `again` = `--destructive`, `hard` = `--input`, `good` = `--accent`, `easy` = `--foreground`; dunkel ergeben sich daraus.

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/components/stats src/i18n src/lib/auth`
Expected: PASS, auch `no-hardcoded-text.test.ts` und die Wörterbuch-Tests.

- [ ] **Step 5: Commit**

```bash
git add -A src/i18n src/app/globals.css src/components/stats "src/app/[lang]/(app)/stats/page.tsx"
git commit -m "feat: add the overview/history switch to the stats tab"
```

### Task 4: Seite „Verlauf“ mit Diagramm

**Files:**
- Create: `src/app/[lang]/(app)/stats/history/page.tsx`
- Create: `src/components/stats/history-data.tsx` (Lader, `HistoryStreak`, `StatsHistory`)
- Create: `src/components/stats/history-chart.tsx` (`"use client"`)
- Create: `src/components/stats/history-skeleton.tsx`
- Modify: `src/lib/time.ts` (`formatWeekdayDay`)
- Modify: `src/components/loaders-guard.test.ts`, `src/components/skeletons.test.tsx`
- Test: `src/components/stats/history-data.test.tsx`, `src/components/stats/history-chart.test.tsx`, `src/lib/time.test.ts`

**Interfaces:**
- Consumes: `dailyRatings`, `History` (Task 1), `loadHistoryData` (Task 2), `StatsViewSwitch`, Texte, Tokens (Task 3), `StreakChip`, `streakOf`, `formatDay`.
- Produces:
  - `export function formatWeekdayDay(day: string, locale: Locale): string` in `time.ts`: „Mi., 2. Dezember“ / “Wed 2 December”.
  - `export function HistoryChart({ days, label }: { days: { day: string; label: string; counts: RatingCounts }[]; label: string })`: `label` je Tag ist der fertige Datumstext der Tageszeile, „Heute, …“ für heute.
  - `export async function HistoryStreak()`, `export async function StatsHistory()`
  - `export function StatsHistorySkeleton({ t }: { t: Dictionary["stats"] })`

- [ ] **Step 1: Write the failing tests.**
  - `time.test.ts`: `formatWeekdayDay("2026-12-02", "de") === "Mi., 2. Dezember"`, `"en"` ergibt `"Wed 2 December"` (Formatierung mit `en-GB`, wie `INTL_LOCALE`).
  - `history-chart.test.tsx`:
    - `zeigt anfangs heute ohne Rahmen`: Tageszeile „Heute, Mi., 2. Dezember: 5 Bewertungen“ und „1 Nochmal, 1 Schwer, 2 Gut, 1 Leicht“, kein Balken mit `aria-pressed="true"`.
    - `wählt einen Tag per Tipp`: Klick auf den Knopf „Mo., 30. November: 3 Bewertungen, 0 Nochmal, …“ ändert die Tageszeile und setzt nur dort `aria-pressed="true"`.
    - `leerer Tag`: Knopf und Zeile sagen „…: keine Bewertung“.
    - `englisch`: „Today, Wed 2 December: 1 review“.
  - `history-data.test.tsx` (Muster wie `stats-data.test.tsx`, `loadHistoryData` gemockt, Uhr mit `vi.setSystemTime`):
    - Kennzahlen: Summe und „Lerntage“, Legende mit Summen je Ergebnis, Hinweis „Üben zählt nicht mit.“, Figur mit Beschriftung „Bewertungen der letzten 30 Tage“, 30 Knöpfe, Achse mit Datum des ersten Tags und „heute“.
    - Heute ohne Bewertung, gestern mit: Zeile „Heute, …: keine Bewertung“, Diagramm vorhanden.
    - Keine Bewertung in 30 Tagen: Leertext, kein Diagramm, keine Legende.
    - `loadHistoryData` wird mit `(db, user.id, expect.any(Date))` aufgerufen.
  - `loaders-guard.test.ts`: `loadHistoryData` mocken, `StatsHistory` und `HistoryStreak` leiten ohne Zugriff um, ohne Abfrage.
  - `skeletons.test.tsx`: `StatsHistorySkeleton` hat die Ladebeschriftung von `LoadingRegion` und keine Nutzerdaten.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/stats src/components/loaders-guard.test.ts src/components/skeletons.test.tsx src/lib/time.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement.**
  - Lader in `history-data.tsx`: `const loadHistory = cache(async () => { const user = await requireActiveUser(); const now = new Date(); … })` liefert `dailyRatings(logs, now)`, die Serie und `now`.
  - `StatsHistory` formatiert die Tageslabels auf dem Server (`formatWeekdayDay`, für heute `t.stats.history.today`). Die Achse nutzt `formatDay(days[0].day, locale, now)` und `t.stats.history`. Aufbau laut Spec, Abschnitt Verlauf: Kennzahlen, Diagramm mit Tageszeile, Legende mit Summen, Hinweis. Bei `total === 0` nur der Leertext.
  - `HistoryChart`: `figure` mit `aria-label`, Tageszeile mit `aria-live="polite"`, je Tag ein `button` über die ganze Höhe mit `aria-label` (Datum, Zahl, vier Ergebnisse) und `aria-pressed` nur nach einem Tipp. Balkenhöhe `style={{ height: \`${(n / max) * 100}%\` }}`, Segmente `flex-col-reverse` mit `style={{ flexGrow: count }}` und `bg-rating-*`.
  - Seite: wie `stats/page.tsx` mit `StatsViewSwitch current="history"`, `Suspense` für `HistoryStreak` (Fallback `StreakChipSkeleton`) und `StatsHistory` (Fallback `StatsHistorySkeleton`). `generateMetadata` liefert `{ title: t.stats.history.metaTitle }`.

- [ ] **Step 4: Run the full checks**

Run: `npm run test:coverage && npm run typecheck && npm run lint`
Expected: alles grün, Abdeckung über den Schwellen.

- [ ] **Step 5: Commit**

```bash
git add -A src "src/app/[lang]/(app)/stats/history"
git commit -m "feat: show daily study ratings on the stats history page"
```

### Task 5: Prüfung im Browser, /unslop-ui, PR

**Files:** keine geplanten, Korrekturen je nach Befund.

- [ ] **Step 1: Lernverlauf anlegen.** Dev-Server anhalten (PGlite erlaubt einen Prozess). Ein Skript im Scratchpad (nicht committet) schreibt für `testnutzer@checkout-trainer.test` über `applyReview` mit zurückdatiertem `now` Bewertungen auf etwa 24 der letzten 30 Tage, mit allen vier Ergebnissen.
- [ ] **Step 2: `/unslop-ui`** über `stats-parts.tsx`, `history-*.tsx`, `stats/history/page.tsx` und die neuen Texte in `de.ts` und `en.ts`. Funde beheben oder den Grund fürs Behalten notieren. Beim Diagramm wiegt die Lesbarkeit ohne Erklärung schwerer.
- [ ] **Step 3: Bedienung prüfen.** Dev-Server aus dem Worktree starten (Launch-Eintrag, bei belegtem Port `checkout-trainer-3001`), anmelden, in 375 px Breite hell und dunkel, Deutsch und Englisch: Umschalter finden, Verlauf öffnen, Balken antippen, zurück zu „Stand“. Prüfen laut Spec, Abschnitt Abnahme. Nicht Eingängiges beheben, mit Test.
- [ ] **Step 4: Prüfungen und Commit der Korrekturen**

Run: `npm run test:coverage && npm run typecheck && npm run lint && npm run format:check`
Expected: grün

- [ ] **Step 5: Push und PR nach `develop`** mit Titel wie die Hauptänderung, Text mit Änderung, Prüfung, Bedienungsurteil mit Screenshots, „no migration“, `Refs #130`. PR-Nummer an die Sitzung des Auftraggebers melden.
