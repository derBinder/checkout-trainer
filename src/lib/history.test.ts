import { describe, expect, it } from "vitest";
import { dailyRatings, historyStart } from "./history";

const now = new Date("2026-12-02T10:00:00Z");
const log = (rating: number, iso: string) => ({ rating, reviewedAt: new Date(iso) });

describe("dailyRatings", () => {
  it("liefert 30 Tage, ältester zuerst, heute zuletzt", () => {
    const history = dailyRatings([], now);
    expect(history.days).toHaveLength(30);
    expect(history.days[0].day).toBe("2026-11-03");
    expect(history.days[29].day).toBe("2026-12-02");
    expect(history.days.every((d) => d.counts.every((n) => n === 0))).toBe(true);
    expect(history.total).toBe(0);
    expect(history.studyDays).toBe(0);
  });

  it("zählt jede Bewertung am Berliner Tag", () => {
    const history = dailyRatings(
      [
        log(1, "2026-12-02T08:00:00Z"),
        log(3, "2026-12-02T08:01:00Z"),
        log(3, "2026-12-02T08:02:00Z"),
        log(4, "2026-12-02T08:03:00Z"),
        // 00:30 Uhr in Berlin am 2. Dezember
        log(2, "2026-12-01T23:30:00Z"),
      ],
      now,
    );
    expect(history.days[29].counts).toEqual([1, 1, 2, 1]);
    expect(history.days[28].counts).toEqual([0, 0, 0, 0]);
    expect(history.totals).toEqual([1, 1, 2, 1]);
    expect(history.total).toBe(5);
    expect(history.studyDays).toBe(1);
  });

  it("ignoriert Bewertungen vor dem Zeitraum", () => {
    const history = dailyRatings([log(3, "2026-11-02T22:59:59Z"), log(4, "2026-11-02T23:00:00Z")], now);
    expect(history.days[0].counts).toEqual([0, 0, 0, 1]);
    expect(history.total).toBe(1);
  });

  it("bleibt über die Zeitumstellung lückenlos", () => {
    const days = dailyRatings([], new Date("2026-11-10T10:00:00Z")).days.map((d) => d.day);
    expect(days[0]).toBe("2026-10-12");
    expect(days[29]).toBe("2026-11-10");
    expect(new Set(days).size).toBe(30);
    expect(days.filter((d) => d === "2026-10-25")).toHaveLength(1);
  });
});

describe("historyStart", () => {
  it("ist Berliner Mitternacht des ältesten Tags", () => {
    expect(historyStart(now).toISOString()).toBe("2026-11-02T23:00:00.000Z");
  });
});
