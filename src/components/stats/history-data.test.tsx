// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/locales";
import { db } from "@/lib/db";

function wrapperFor(locale: Locale) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <I18nProvider locale={locale}>{children}</I18nProvider>;
  };
}

const user = vi.hoisted(() => ({ id: "u1", status: "active" as const, role: "user", newPerDay: 5 }));
const request = vi.hoisted(() => ({ lang: "de" }));
vi.mock("next/root-params", () => ({ lang: async () => request.lang }));
const queries = vi.hoisted(() => ({ loadHistoryData: vi.fn() }));
vi.mock("@/lib/auth/guard", () => ({ requireActiveUser: async () => user }));
vi.mock("@/lib/review/queries", () => ({ loadHistoryData: queries.loadHistoryData }));

const { StatsHistory, HistoryStreak } = await import("./history-data");

const log = (rating: number, iso: string) => ({ rating, reviewedAt: new Date(iso) });

beforeEach(() => {
  vi.clearAllMocks();
  request.lang = "de";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-02T10:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("StatsHistory", () => {
  it("zeigt Summen, Diagramm, Legende und Hinweis", async () => {
    queries.loadHistoryData.mockResolvedValue({
      logs: [log(1, "2026-12-01T09:00:00Z"), log(3, "2026-12-02T09:00:00Z"), log(3, "2026-12-02T09:05:00Z")],
      streakDays: [],
    });
    render(await StatsHistory(), { wrapper: wrapperFor("de") });

    expect(queries.loadHistoryData).toHaveBeenCalledWith(db, "u1", expect.any(Date));
    expect(screen.getByText("Bewertungen in 30 Tagen").nextElementSibling?.textContent).toBe("3");
    expect(screen.getByText("Lerntage").nextElementSibling?.textContent).toBe("2");
    expect(screen.getByText("Heute, Mi., 2. Dezember: 2 Bewertungen")).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(30);
    expect(screen.getByText("3. November")).toBeTruthy();
    const legend = screen.getByRole("list");
    expect(legend.textContent).toBe("Nochmal1Schwer0Gut2Leicht0");
    expect(screen.getByText("Die Bewertungen stammen nur aus „Lernen“.")).toBeTruthy();
  });

  it("zeigt heute ohne Bewertung, wenn nur frühere Tage welche haben", async () => {
    queries.loadHistoryData.mockResolvedValue({ logs: [log(2, "2026-11-20T09:00:00Z")], streakDays: [] });
    render(await StatsHistory(), { wrapper: wrapperFor("de") });
    expect(screen.getByText("Heute, Mi., 2. Dezember: keine Bewertung")).toBeTruthy();
    expect(screen.getByRole("figure")).toBeTruthy();
  });

  it("zeigt ohne Bewertung in 30 Tagen nur einen Text", async () => {
    queries.loadHistoryData.mockResolvedValue({ logs: [], streakDays: [] });
    render(await StatsHistory(), { wrapper: wrapperFor("de") });
    expect(
      screen.getByText(
        "In den letzten 30 Tagen hast du nichts gelernt. Lerne unter „Heute“, dann füllt sich der Verlauf.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("schreibt auf Englisch", async () => {
    request.lang = "en";
    queries.loadHistoryData.mockResolvedValue({ logs: [log(4, "2026-12-02T09:00:00Z")], streakDays: [] });
    render(await StatsHistory(), { wrapper: wrapperFor("en") });
    expect(screen.getByText("Today, Wed 2 December: 1 review")).toBeTruthy();
    expect(screen.getByText("reviews in 30 days")).toBeTruthy();
    expect(screen.getByText("3 November")).toBeTruthy();
  });
});

describe("StatsHistory ohne Bewertung auf Englisch", () => {
  it("nennt den nächsten Schritt", async () => {
    request.lang = "en";
    queries.loadHistoryData.mockResolvedValue({ logs: [], streakDays: [] });
    render(await StatsHistory(), { wrapper: wrapperFor("en") });
    expect(
      screen.getByText("You haven't studied in the last 30 days. Study on “Today” and your history fills up."),
    ).toBeTruthy();
  });
});

describe("HistoryStreak", () => {
  it("zeigt die Serie aus den Serientagen", async () => {
    queries.loadHistoryData.mockResolvedValue({ logs: [], streakDays: ["2026-12-01", "2026-12-02"] });
    render(await HistoryStreak(), { wrapper: wrapperFor("de") });
    expect(screen.getByText("2 Tage")).toBeTruthy();
  });
});
