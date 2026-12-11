import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/auth/guard";
import { learnMoreCards, learnMoreReviews } from "./actions";

const getActiveUser = vi.fn<() => Promise<SessionUser | null>>();
const grantExtraNewCards = vi.fn();
const grantExtraReviews = vi.fn();
const redirect = vi.fn();
const revalidatePath = vi.fn();
const requestHeaders = vi.hoisted(() => ({ current: new Headers() }));
vi.mock("@/lib/auth/guard", () => ({ getActiveUser: () => getActiveUser() }));
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePath(...args),
}));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => redirect(to) }));
vi.mock("./grant-extra-cards", () => ({
  grantExtraNewCards: (...args: unknown[]) => grantExtraNewCards(...args),
}));
vi.mock("./grant-extra-reviews", () => ({
  grantExtraReviews: (...args: unknown[]) => grantExtraReviews(...args),
}));

const sessionUser = (status: SessionUser["status"]): SessionUser => ({
  id: "u1",
  email: "u1@x.test",
  name: "u1",
  status,
  role: "user",
  newPerDay: 10,
});

beforeEach(() => {
  vi.clearAllMocks();
  requestHeaders.current = new Headers();
});

describe("learnMoreCards", () => {
  it("refuses without an active session and grants nothing", async () => {
    getActiveUser.mockResolvedValue(null);
    expect(await learnMoreCards()).toEqual({ ok: false, reason: "auth" });
    expect(grantExtraNewCards).not.toHaveBeenCalled();
  });

  it("uses the session's user id, ignoring any argument", async () => {
    getActiveUser.mockResolvedValue(sessionUser("active"));
    grantExtraNewCards.mockResolvedValue({ ok: true });
    await (learnMoreCards as (...a: unknown[]) => Promise<unknown>)({ userId: "u2" });
    expect(grantExtraNewCards).toHaveBeenCalledWith({}, "u1", expect.any(Date));
    expect(redirect).toHaveBeenCalledWith("/study");
  });

  it("opens the study page in the language of the request", async () => {
    requestHeaders.current = new Headers({ "x-locale": "de" });
    getActiveUser.mockResolvedValue(sessionUser("active"));
    grantExtraNewCards.mockResolvedValue({ ok: true });
    await learnMoreCards();
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/(app)/today", "page");
    expect(redirect).toHaveBeenCalledWith("/de/study");
  });

  it("passes a refusal through without redirecting", async () => {
    getActiveUser.mockResolvedValue(sessionUser("active"));
    grantExtraNewCards.mockResolvedValue({ ok: false, reason: "not-done" });
    expect(await learnMoreCards()).toEqual({ ok: false, reason: "not-done" });
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe("learnMoreReviews", () => {
  it("refuses without an active session and grants nothing", async () => {
    getActiveUser.mockResolvedValue(null);
    expect(await learnMoreReviews()).toEqual({ ok: false, reason: "auth" });
    expect(grantExtraReviews).not.toHaveBeenCalled();
  });

  it("grants for the session's user and opens the study page", async () => {
    requestHeaders.current = new Headers({ "x-locale": "en" });
    getActiveUser.mockResolvedValue(sessionUser("active"));
    grantExtraReviews.mockResolvedValue({ ok: true });
    await (learnMoreReviews as (...a: unknown[]) => Promise<unknown>)({ userId: "u2" });
    expect(grantExtraReviews).toHaveBeenCalledWith({}, "u1", expect.any(Date));
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/(app)/today", "page");
    expect(redirect).toHaveBeenCalledWith("/en/study");
  });

  it("passes a refusal through without redirecting", async () => {
    getActiveUser.mockResolvedValue(sessionUser("active"));
    grantExtraReviews.mockResolvedValue({ ok: false, reason: "none-waiting" });
    expect(await learnMoreReviews()).toEqual({ ok: false, reason: "none-waiting" });
    expect(redirect).not.toHaveBeenCalled();
  });
});
