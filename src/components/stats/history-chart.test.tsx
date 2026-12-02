// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/locales";
import type { RatingCounts } from "@/lib/history";
import { HistoryChart } from "./history-chart";

function wrapperFor(locale: Locale) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <I18nProvider locale={locale}>{children}</I18nProvider>;
  };
}

const days: { day: string; label: string; counts: RatingCounts }[] = [
  { day: "2026-11-30", label: "Mo., 30. November", counts: [0, 1, 2, 0] },
  { day: "2026-12-01", label: "Di., 1. Dezember", counts: [0, 0, 0, 0] },
  { day: "2026-12-02", label: "Heute, Mi., 2. Dezember", counts: [1, 1, 2, 1] },
];

function pressed() {
  return screen.getAllByRole("button").filter((b) => b.getAttribute("aria-pressed") === "true");
}

describe("HistoryChart", () => {
  it("zeigt anfangs heute ohne Rahmen", () => {
    render(<HistoryChart days={days} start="30. November" />, { wrapper: wrapperFor("de") });
    expect(screen.getByText("Heute, Mi., 2. Dezember: 5 Bewertungen")).toBeTruthy();
    expect(screen.getByText("1 Nochmal, 1 Schwer, 2 Gut, 1 Leicht")).toBeTruthy();
    expect(pressed()).toHaveLength(0);
    expect(screen.getByRole("figure", { name: "Bewertungen der letzten 30 Tage" })).toBeTruthy();
    expect(screen.getByText("30. November")).toBeTruthy();
    expect(screen.getByText("heute")).toBeTruthy();
  });

  it("wählt einen Tag per Tipp", async () => {
    const user = userEvent.setup();
    render(<HistoryChart days={days} start="30. November" />, { wrapper: wrapperFor("de") });
    const monday = screen.getByRole("button", {
      name: "Mo., 30. November: 3 Bewertungen, 0 Nochmal, 1 Schwer, 2 Gut, 0 Leicht",
    });
    await user.click(monday);
    expect(screen.getByText("Mo., 30. November: 3 Bewertungen")).toBeTruthy();
    expect(screen.getByText("0 Nochmal, 1 Schwer, 2 Gut, 0 Leicht")).toBeTruthy();
    expect(pressed()).toEqual([monday]);
  });

  it("nennt einen leeren Tag", async () => {
    const user = userEvent.setup();
    render(<HistoryChart days={days} start="30. November" />, { wrapper: wrapperFor("de") });
    await user.click(screen.getByRole("button", { name: "Di., 1. Dezember: keine Bewertung" }));
    expect(screen.getByText("Di., 1. Dezember: keine Bewertung")).toBeTruthy();
  });

  it("behält den gewählten Tag, wenn das Fenster weiterrückt", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<HistoryChart days={days} start="30. November" />, { wrapper: wrapperFor("de") });
    await user.click(screen.getByRole("button", { name: "Di., 1. Dezember: keine Bewertung" }));
    const next = [...days.slice(1), { day: "2026-12-03", label: "Heute, Do., 3. Dezember", counts: [0, 0, 1, 0] }];
    rerender(<HistoryChart days={next as typeof days} start="1. Dezember" />);
    expect(screen.getByText("Di., 1. Dezember: keine Bewertung")).toBeTruthy();
    expect(pressed()).toEqual([screen.getByRole("button", { name: "Di., 1. Dezember: keine Bewertung" })]);
  });

  it("zeigt heute, wenn der gewählte Tag aus dem Fenster fällt", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<HistoryChart days={days} start="30. November" />, { wrapper: wrapperFor("de") });
    await user.click(screen.getByRole("button", { name: /^Mo\., 30\. November/ }));
    const next = [...days.slice(1), { day: "2026-12-03", label: "Heute, Do., 3. Dezember", counts: [0, 0, 1, 0] }];
    rerender(<HistoryChart days={next as typeof days} start="1. Dezember" />);
    expect(screen.getByText("Heute, Do., 3. Dezember: 1 Bewertung")).toBeTruthy();
    expect(pressed()).toHaveLength(0);
  });

  it("schreibt auf Englisch", () => {
    const en = [{ day: "2026-12-02", label: "Today, Wed 2 December", counts: [0, 0, 1, 0] as RatingCounts }];
    render(<HistoryChart days={en} start="2 December" />, { wrapper: wrapperFor("en") });
    expect(screen.getByText("Today, Wed 2 December: 1 review")).toBeTruthy();
    expect(screen.getByText("0 Again, 0 Hard, 1 Good, 0 Easy")).toBeTruthy();
    expect(screen.getByText("today")).toBeTruthy();
  });
});
