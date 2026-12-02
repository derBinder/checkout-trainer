import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Jeder Datenbaustein ruft zuerst die Zugriffsprüfung auf. Wirft sie die
// Umleitung, darf keine Abfrage laufen: sonst kämen Nutzerdaten in die Antwort.
const queries = vi.hoisted(() => ({
  loadQueue: vi.fn(),
  loadReviewedToday: vi.fn(),
  loadStatsData: vi.fn(),
  loadStreakDays: vi.fn(),
  loadHistoryData: vi.fn(),
  listUsers: vi.fn(),
  cardView: vi.fn(),
  loadExtraCards: vi.fn(),
}));

vi.mock("@/lib/auth/guard", () => ({
  getSessionUser: async () => null,
  getActiveUser: async () => null,
  requireActiveUser: async () => redirect("/de/sign-in"),
  requireAdmin: async () => redirect("/de/sign-in"),
}));
vi.mock("@/lib/review/queries", () => ({
  loadQueue: queries.loadQueue,
  loadReviewedToday: queries.loadReviewedToday,
  loadStatsData: queries.loadStatsData,
  loadStreakDays: queries.loadStreakDays,
  loadHistoryData: queries.loadHistoryData,
}));
vi.mock("@/app/[lang]/(app)/admin/admin-users", () => ({ listUsers: queries.listUsers }));
vi.mock("@/lib/extra-cards-db", () => ({ loadExtraCards: queries.loadExtraCards }));
// Kartenansichten sind Lerninhalte: Ohne Zugriff entsteht keine.
vi.mock("@/components/study/card-view", () => ({ cardView: queries.cardView }));

const { TodayOverview, TodayStreak } = await import("./today/today-data");
const { StatsOverview, StatsStreak } = await import("./stats/stats-data");
const { StatsHistory, HistoryStreak } = await import("./stats/history-data");
const { StudySessionData } = await import("./study/study-data");
const { NewPerDayField, ExtraCardsField, DeleteAccountSection } = await import("./settings/settings-data");
const { UserList } = await import("./admin/admin-data");
const { PracticeData } = await import("./practice/practice-data");

async function expectRedirectWithoutQueries(load: () => Promise<unknown>) {
  const error = await load().then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toHaveProperty("digest", expect.stringMatching(/^NEXT_REDIRECT;/));
  expect(queries.loadQueue).not.toHaveBeenCalled();
  expect(queries.loadReviewedToday).not.toHaveBeenCalled();
  expect(queries.loadStatsData).not.toHaveBeenCalled();
  expect(queries.loadStreakDays).not.toHaveBeenCalled();
  expect(queries.loadHistoryData).not.toHaveBeenCalled();
  expect(queries.listUsers).not.toHaveBeenCalled();
  expect(queries.cardView).not.toHaveBeenCalled();
  expect(queries.loadExtraCards).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Datenbausteine ohne Zugriff", () => {
  it("today-data", async () => {
    await expectRedirectWithoutQueries(TodayOverview);
    await expectRedirectWithoutQueries(TodayStreak);
  });

  it("stats-data", async () => {
    await expectRedirectWithoutQueries(StatsOverview);
    await expectRedirectWithoutQueries(StatsStreak);
  });

  it("history-data", async () => {
    await expectRedirectWithoutQueries(StatsHistory);
    await expectRedirectWithoutQueries(HistoryStreak);
  });

  it("study-data", async () => {
    await expectRedirectWithoutQueries(StudySessionData);
  });

  it("settings-data", async () => {
    await expectRedirectWithoutQueries(NewPerDayField);
    await expectRedirectWithoutQueries(ExtraCardsField);
    await expectRedirectWithoutQueries(DeleteAccountSection);
  });

  it("practice-data", async () => {
    await expectRedirectWithoutQueries(PracticeData);
  });

  it("admin-data", async () => {
    await expectRedirectWithoutQueries(UserList);
  });
});
