// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { CARDS, cardsFor } from "@/lib/cards";
import { NO_EXTRA_CARDS } from "@/lib/extra-cards";
import { practiceGroups, RANGES, type RangeId } from "@/lib/practice/filter";
import { DEFAULT_SELECTION, type PracticeSelection } from "@/lib/practice/selection";
import { PracticeSelect } from "./practice-select";

const CARD_META = cardsFor(NO_EXTRA_CARDS).map((c) => ({ rest: c.rest, groups: practiceGroups(c), hard: false }));
const ALL_META = CARDS.map((c) => ({ rest: c.rest, groups: practiceGroups(c), hard: false }));
const CORE_RANGES = RANGES.map((r) => r.id).filter((id) => id !== "171-230");

function Harness({
  initial = { ...DEFAULT_SELECTION, ranges: CORE_RANGES },
  onStart = () => {},
  onSave = () => {},
  cards = CARD_META,
  ranges = CORE_RANGES,
}: {
  initial?: PracticeSelection;
  onStart?: () => void;
  onSave?: (s: PracticeSelection) => void;
  cards?: { rest: number; groups: ReturnType<typeof practiceGroups>; hard: boolean }[];
  ranges?: RangeId[];
}) {
  const [selection, setSelection] = useState(initial);
  return (
    <PracticeSelect
      cards={cards}
      ranges={ranges}
      selection={selection}
      onChange={(s) => {
        setSelection(s);
        onSave(s);
      }}
      onStart={onStart}
    />
  );
}

function renderSelect(props: Parameters<typeof Harness>[0] = {}, locale: "de" | "en" = "de") {
  return render(
    <I18nProvider locale={locale}>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const start = () => screen.getByRole("button", { name: "Los" });
const range = (name: string) => within(screen.getByRole("group", { name: "Bereich" })).getByRole("button", { name });
const kind = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Kartenart" })).getByRole("radio", { name });
const exercise = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Übung" })).getByRole("radio", { name });

describe("PracticeSelect", () => {
  it("wählt beim ersten Öffnen „Wege“, alle Bereiche und alle Karten", () => {
    renderSelect();
    expect((exercise("Wege") as HTMLInputElement).checked).toBe(true);
    const chips = within(screen.getByRole("group", { name: "Bereich" })).getAllByRole("button");
    expect(chips.map((c) => c.textContent)).toEqual([
      "2–40",
      "41–60",
      "61–80",
      "81–100",
      "101–120",
      "121–140",
      "141–170",
    ]);
    for (const chip of chips) expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect((kind("Alle") as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("20 von 402 Karten")).toBeTruthy();
    expect(start().hasAttribute("disabled")).toBe(false);
  });

  it("sperrt „Los“ ohne Bereich und sagt warum", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: ["2-40"] }, onStart });
    await user.click(range("2–40"));
    expect(range("2–40").getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("Wähle mindestens einen Bereich.")).toBeTruthy();
    expect(start().hasAttribute("disabled")).toBe(true);
    await user.click(start());
    expect(onStart).not.toHaveBeenCalled();
  });

  it("sperrt „Los“, wenn keine Karte zur Auswahl passt", async () => {
    const user = userEvent.setup();
    renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: ["2-40"] } });
    await user.click(kind("Fehlwürfe"));
    expect(screen.getByText("Zu dieser Auswahl gibt es keine Karten.")).toBeTruthy();
    expect(start().hasAttribute("disabled")).toBe(true);
  });

  it("zählt die Karten der Auswahl und startet", async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    const onSave = vi.fn();
    renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: ["2-40"], kind: "misses" }, onStart, onSave });
    await user.click(range("41–60"));
    expect(screen.getByText("1 Karte")).toBeTruthy();
    expect(onSave).toHaveBeenLastCalledWith({
      exercise: "routes",
      ranges: ["2-40", "41-60"],
      kind: "misses",
      hard: false,
    });
    await user.click(start());
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("zeigt für „Rechnen“ nur einen Satz zur Übung und „Los“", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: [] }, onSave });
    await user.click(exercise("Rechnen"));
    expect(onSave).toHaveBeenLastCalledWith({ exercise: "math", ranges: [], kind: "all", hard: false });
    expect(screen.queryByRole("group", { name: "Bereich" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Kartenart" })).toBeNull();
    expect(
      screen.getByText(
        "Zehn kurze Rechnungen vor dem Checkout. Was bleibt nach drei Darts, und ist es eine Bogey-Zahl?",
      ),
    ).toBeTruthy();
    expect(start().hasAttribute("disabled")).toBe(false);
  });

  it("zeigt den Bereich 171–230 nur, wenn er angeboten wird, und zählt dort die Stellwürfe", async () => {
    const user = userEvent.setup();
    renderSelect({ cards: ALL_META, ranges: RANGES.map((r) => r.id), initial: { ...DEFAULT_SELECTION, ranges: [] } });
    const chips = within(screen.getByRole("group", { name: "Bereich" })).getAllByRole("button");
    expect(chips.at(-1)?.textContent).toBe("171–230");
    await user.click(range("171–230"));
    await user.click(kind("Stellwürfe"));
    expect(screen.getByText("20 von 60 Karten")).toBeTruthy();
    await user.click(kind("Fehlwürfe"));
    expect(screen.getByText("Zu dieser Auswahl gibt es keine Karten.")).toBeTruthy();
  });

  describe("Nur schwierige Karten", () => {
    // Zwei schwierige Karten bei 70 (Weg und Fehlwurf), eine bei 20.
    const HARD_IDS = new Set(["r-70", "m-70-0", "r-20"]);
    const HARD_META = cardsFor(NO_EXTRA_CARDS).map((c) => ({
      rest: c.rest,
      groups: practiceGroups(c),
      hard: HARD_IDS.has(c.id),
    }));
    const hardSwitch = () => screen.getByRole("switch", { name: "Nur schwierige Karten" });

    it("ist aus und nennt, wie viele Karten schwierig sind", () => {
      renderSelect({ cards: HARD_META });
      expect(hardSwitch().getAttribute("aria-checked")).toBe("false");
      expect(screen.getByText("3 Karten mit „Nochmal“ beim Lernen, letzte 30 Tage")).toBeTruthy();
      expect(screen.getByText("20 von 402 Karten")).toBeTruthy();
    });

    it("beschränkt die Runde auf die schwierigen Karten aus Bereich und Kartenart", async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      renderSelect({ cards: HARD_META, onSave });
      await user.click(hardSwitch());
      expect(hardSwitch().getAttribute("aria-checked")).toBe("true");
      expect(onSave).toHaveBeenLastCalledWith({ exercise: "routes", ranges: CORE_RANGES, kind: "all", hard: true });
      expect(screen.getByText("3 Karten")).toBeTruthy();
      await user.click(kind("Fehlwürfe"));
      expect(screen.getByText("1 Karte")).toBeTruthy();
      await user.click(range("61–80"));
      expect(
        screen.getByText(
          "Zu dieser Auswahl gibt es keine schwierigen Karten. Erweitere die Auswahl oder schalte „Nur schwierige Karten“ aus.",
        ),
      ).toBeTruthy();
      expect(start().hasAttribute("disabled")).toBe(true);
    });

    it("sagt, wenn es keine schwierigen Karten gibt, und sperrt dann „Los“", () => {
      renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: CORE_RANGES, hard: true } });
      expect(screen.getByText("Keine Karte mit „Nochmal“ beim Lernen, letzte 30 Tage")).toBeTruthy();
      expect(
        screen.getByText("Es gibt gerade keine schwierigen Karten. Schalte „Nur schwierige Karten“ aus."),
      ).toBeTruthy();
      expect(start().hasAttribute("disabled")).toBe(true);
    });

    it("zählt eine einzelne schwierige Karte in der Einzahl", () => {
      const one = CARD_META.map((m, i) => ({ ...m, hard: i === 0 }));
      renderSelect({ cards: one });
      expect(screen.getByText("1 Karte mit „Nochmal“ beim Lernen, letzte 30 Tage")).toBeTruthy();
    });

    it("gibt es bei „Rechnen“ nicht", async () => {
      const user = userEvent.setup();
      renderSelect({ cards: HARD_META });
      await user.click(exercise("Rechnen"));
      expect(screen.queryByRole("switch")).toBeNull();
    });

    it("spricht Englisch", () => {
      renderSelect({ cards: HARD_META }, "en");
      expect(screen.getByRole("switch", { name: "Only hard cards" })).toBeTruthy();
      expect(screen.getByText("3 cards rated “Again” while studying, last 30 days")).toBeTruthy();
    });

    it("sagt auf Englisch, wenn keine schwierige Karte zur Auswahl passt", () => {
      renderSelect({ initial: { ...DEFAULT_SELECTION, ranges: CORE_RANGES, hard: true } }, "en");
      expect(screen.getByText("There are no hard cards right now. Turn off “Only hard cards”.")).toBeTruthy();
    });

    it("rät auf Englisch zu mehr Auswahl, wenn es schwierige Karten nur anderswo gibt", () => {
      renderSelect({ cards: HARD_META, initial: { ...DEFAULT_SELECTION, ranges: ["41-60"], hard: true } }, "en");
      expect(
        screen.getByText("No hard cards match this selection. Widen the selection or turn off “Only hard cards”."),
      ).toBeTruthy();
    });

    it("sagt auf Englisch, wenn es keine oder eine schwierige Karte gibt", () => {
      const { unmount } = renderSelect({}, "en");
      expect(screen.getByText("No card rated “Again” while studying, last 30 days")).toBeTruthy();
      unmount();
      renderSelect({ cards: CARD_META.map((m, i) => ({ ...m, hard: i === 0 })) }, "en");
      expect(screen.getByText("1 card rated “Again” while studying, last 30 days")).toBeTruthy();
    });
  });

  it("spricht Englisch", () => {
    renderSelect({}, "en");
    expect(screen.getByRole("radiogroup", { name: "Exercise" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Setups" })).toBeTruthy();
    expect(screen.getByText("20 of 402 cards")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
  });
});
