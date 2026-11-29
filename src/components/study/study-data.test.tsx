// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { rate } from "@/lib/srs/fsrs";
import { I18nProvider } from "@/i18n/client";

// Die Komponenten lesen die Sprache aus dem I18nProvider des Root-Layouts.
function wrapper({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="de">{children}</I18nProvider>;
}

const user = vi.hoisted(() => ({
  id: "u1",
  email: "spieler@beispiel.de",
  name: "Spieler",
  status: "active" as const,
  role: "user",
  newPerDay: 5,
}));
const loadQueue = vi.hoisted(() => vi.fn());
const loadReviewedToday = vi.hoisted(() => vi.fn());
// Sprache der Adresse; ein Test hält sie an, um die Reihenfolge der Abfragen zu sehen.
const language = vi.hoisted(() => ({ hold: null as Promise<void> | null }));
vi.mock("next/root-params", () => ({
  lang: async () => {
    await language.hold;
    return "de";
  },
}));
vi.mock("@/lib/auth/guard", () => ({ requireActiveUser: async () => user }));
vi.mock("@/lib/review/queries", () => ({ loadQueue, loadReviewedToday }));
vi.mock("@/lib/review/actions", () => ({ submitReview: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ bfcacheId: "seite", refresh: vi.fn(), replace: vi.fn() }),
}));

const { StudySessionData } = await import("./study-data");

beforeEach(() => {
  language.hold = null;
  loadQueue.mockReset();
  loadReviewedToday.mockReset();
  loadReviewedToday.mockResolvedValue([]);
});

describe("StudySessionData", () => {
  it("startet die Sitzung mit den heutigen Karten und lässt unbekannte weg", async () => {
    const now = new Date();
    loadQueue.mockResolvedValue({
      cardIds: ["r-5", "gibt-es-nicht", "r-7"],
      states: { "r-5": rate(null, 3, now) },
    });
    render(await StudySessionData(), { wrapper });

    expect(loadQueue).toHaveBeenCalledWith(db, user, expect.any(Date));
    expect(screen.getByText("1 / 2")).toBeTruthy();
    expect(screen.getByText("5", { selector: "p" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ohne Eingabe aufdecken" })).toBeTruthy();

    // Die Karten bringen mit, wogegen ein eingegebener Weg geprüft wird.
    fireEvent.click(screen.getByRole("button", { name: "Single 1" }));
    fireEvent.click(screen.getByRole("radio", { name: "Doppel" }));
    fireEvent.click(screen.getByRole("button", { name: "Doppel 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByRole("status").textContent).toBe("Bester Weg");
  });

  it("zählt heute schon erledigte Karten mit, aber keine, die noch ansteht", async () => {
    loadQueue.mockResolvedValue({ cardIds: ["r-5", "r-7"], states: {} });
    loadReviewedToday.mockResolvedValue(["r-2", "r-3", "r-5"]);
    render(await StudySessionData(), { wrapper });

    expect(loadReviewedToday).toHaveBeenCalledWith(db, "u1", expect.any(Date));
    expect(screen.getByText("3 / 4")).toBeTruthy();
  });

  it("lädt die Warteschlange, ohne auf das Wörterbuch zu warten", async () => {
    let release = () => {};
    language.hold = new Promise((resolve) => {
      release = resolve;
    });
    loadQueue.mockResolvedValue({ cardIds: ["r-5"], states: {} });
    const pending = StudySessionData();
    await vi.waitFor(() => expect(loadQueue).toHaveBeenCalled());
    release();
    render(await pending, { wrapper });
    expect(screen.getByText("1 / 1")).toBeTruthy();
  });

  it("leitet zur Übersicht um, wenn heute nichts zu lernen ist", async () => {
    loadQueue.mockResolvedValue({ cardIds: [], states: {} });
    await expect(StudySessionData()).rejects.toHaveProperty(
      "digest",
      expect.stringMatching(/^NEXT_REDIRECT;.*;\/de\/today;/),
    );
  });
});
