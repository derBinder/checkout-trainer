import { describe, expect, it } from "vitest";
import { buildQueue, effectiveNewLimit, effectiveReviewLimit, REVIEW_LIMIT } from "./queue";

const now = new Date("2026-11-11T10:00:00Z");
const order = ["r-2", "r-3", "r-4", "r-5"];
const yesterday = new Date("2026-11-10T08:00:00Z");
const NO_CAP = { reviewLimit: REVIEW_LIMIT, reviewedToday: new Set<string>() };
const st = (cardId: string, retrievability: number, newToday = false, due = yesterday) => ({
  cardId,
  due,
  retrievability,
  newToday,
});

describe("buildQueue", () => {
  it("returns due cards by due date and the remaining new-card budget", () => {
    const q = buildQueue({
      order,
      states: [
        { cardId: "r-3", due: new Date("2026-11-10T08:00:00Z"), retrievability: 0.9, newToday: false },
        { cardId: "r-2", due: new Date("2026-11-11T20:00:00Z"), retrievability: 0.9, newToday: false },
        { cardId: "r-9999", due: new Date("2026-11-01T00:00:00Z"), retrievability: 0.9, newToday: false },
      ],
      now,
      newPerDay: 2,
      introducedToday: 1,
      ...NO_CAP,
    });
    expect(q).toEqual({ due: ["r-3", "r-2"], fresh: ["r-4"], waiting: 0 });
  });

  it("gives no new cards once the daily budget is used", () => {
    expect(buildQueue({ order, states: [], now, newPerDay: 2, introducedToday: 5, ...NO_CAP }).fresh).toEqual([]);
  });

  it("excludes cards due after the end of the Berlin day", () => {
    const q = buildQueue({
      order,
      states: [{ cardId: "r-2", due: new Date("2026-11-11T23:00:00Z"), retrievability: 0.9, newToday: false }],
      now,
      newPerDay: 0,
      introducedToday: 0,
      ...NO_CAP,
    });
    expect(q.due).toEqual([]);
  });
});

describe("buildQueue with a review limit", () => {
  const base = { order, now, newPerDay: 0, introducedToday: 0 };

  it("caps reviews and sorts the weakest first", () => {
    const q = buildQueue({
      ...base,
      states: [st("r-2", 0.8), st("r-3", 0.5), st("r-4", 0.7)],
      reviewLimit: 2,
      reviewedToday: new Set(),
    });
    expect(q).toEqual({ due: ["r-3", "r-4"], fresh: [], waiting: 1 });
  });

  it("breaks ties by due date, then card order", () => {
    const earlier = new Date("2026-11-09T08:00:00Z");
    const q = buildQueue({
      ...base,
      states: [st("r-5", 0.6), st("r-4", 0.6), st("r-3", 0.6, false, earlier)],
      reviewLimit: 5,
      reviewedToday: new Set(),
    });
    expect(q.due).toEqual(["r-3", "r-4", "r-5"]);
  });

  it("counts today's reviews of older cards against the limit", () => {
    const q = buildQueue({
      ...base,
      states: [st("r-2", 0.9, false, new Date("2026-11-20T08:00:00Z")), st("r-3", 0.5), st("r-4", 0.6)],
      reviewLimit: 2,
      reviewedToday: new Set(["r-2"]),
    });
    expect(q).toEqual({ due: ["r-3"], fresh: [], waiting: 1 });
  });

  it("does not count today's review of a card that is switched off now", () => {
    const q = buildQueue({
      ...base,
      states: [st("n-170-0-S1", 0.9, false, new Date("2026-11-20T08:00:00Z")), st("r-3", 0.5), st("r-4", 0.6)],
      reviewLimit: 2,
      reviewedToday: new Set(["n-170-0-S1"]),
    });
    expect(q).toEqual({ due: ["r-3", "r-4"], fresh: [], waiting: 0 });
  });

  it("keeps a card rated again today without using a second slot", () => {
    const q = buildQueue({
      ...base,
      states: [st("r-2", 0.95, false, now), st("r-3", 0.5), st("r-4", 0.6)],
      reviewLimit: 2,
      reviewedToday: new Set(["r-2"]),
    });
    expect(q).toEqual({ due: ["r-3", "r-2"], fresh: [], waiting: 1 });
  });

  it("does not count cards introduced today", () => {
    const q = buildQueue({
      ...base,
      states: [st("r-2", 0.4, true, now), st("r-3", 0.5)],
      reviewLimit: 1,
      reviewedToday: new Set(["r-2"]),
    });
    expect(q).toEqual({ due: ["r-2", "r-3"], fresh: [], waiting: 0 });
  });

  it("pauses new cards while reviews wait", () => {
    const q = buildQueue({
      ...base,
      newPerDay: 5,
      states: [st("r-2", 0.5), st("r-3", 0.6)],
      reviewLimit: 1,
      reviewedToday: new Set(),
    });
    expect(q).toEqual({ due: ["r-2"], fresh: [], waiting: 1 });
  });

  it("gives new cards once every due card fits", () => {
    const q = buildQueue({ ...base, newPerDay: 1, states: [st("r-2", 0.5)], reviewLimit: 1, reviewedToday: new Set() });
    expect(q).toEqual({ due: ["r-2"], fresh: ["r-3"], waiting: 0 });
  });
});

describe("effectiveReviewLimit", () => {
  it("is 20 without an allowance", () => {
    expect(effectiveReviewLimit({ extraReviewDay: null, extraReviewCount: 0 }, now)).toBe(20);
  });

  it("adds an allowance granted for today", () => {
    expect(effectiveReviewLimit({ extraReviewDay: "2026-11-11", extraReviewCount: 10 }, now)).toBe(30);
  });

  it("ignores an allowance from yesterday", () => {
    expect(effectiveReviewLimit({ extraReviewDay: "2026-11-10", extraReviewCount: 10 }, now)).toBe(20);
  });
});

describe("effectiveNewLimit", () => {
  it("is newPerDay without an allowance", () => {
    expect(effectiveNewLimit({ newPerDay: 10, extraNewDay: null, extraNewCount: 0 }, now)).toBe(10);
  });

  it("adds an allowance granted for today", () => {
    expect(effectiveNewLimit({ newPerDay: 10, extraNewDay: "2026-11-11", extraNewCount: 5 }, now)).toBe(15);
  });

  it("ignores a stale allowance from yesterday", () => {
    expect(effectiveNewLimit({ newPerDay: 10, extraNewDay: "2026-11-10", extraNewCount: 5 }, now)).toBe(10);
  });

  it("follows the Berlin day boundary, not UTC", () => {
    const allowance = { newPerDay: 10, extraNewDay: "2026-11-11", extraNewCount: 5 };
    // 22:59 UTC is 23:59 in Berlin (CET), still 11 November.
    expect(effectiveNewLimit(allowance, new Date("2026-11-11T22:59:00Z"))).toBe(15);
    // 23:00 UTC is midnight in Berlin: 12 November, the allowance has expired.
    expect(effectiveNewLimit(allowance, new Date("2026-11-11T23:00:00Z"))).toBe(10);
    // 23:30 UTC on 10 November is already 11 November in Berlin.
    expect(effectiveNewLimit(allowance, new Date("2026-11-10T23:30:00Z"))).toBe(15);
  });
});
