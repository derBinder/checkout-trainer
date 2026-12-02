import { describe, expect, it, vi } from "vitest";
import { dayEnd, dayKey, dayStart, formatDate, formatDay, formatWeekdayDay } from "./time";

describe("dayKey", () => {
  it("uses the Europe/Berlin day across the March 2026 DST change", () => {
    expect(dayKey(new Date("2026-03-28T22:59:00Z"))).toBe("2026-03-28");
    expect(dayKey(new Date("2026-03-28T23:01:00Z"))).toBe("2026-03-29");
    expect(dayKey(new Date("2026-03-29T21:59:00Z"))).toBe("2026-03-29");
    expect(dayKey(new Date("2026-03-29T22:01:00Z"))).toBe("2026-03-30");
  });
});

describe("dayStart / dayEnd", () => {
  it("returns the Berlin day boundaries as UTC instants (winter)", () => {
    const d = new Date("2026-11-11T10:00:00Z");
    expect(dayStart(d).toISOString()).toBe("2026-11-10T23:00:00.000Z");
    expect(dayEnd(d).toISOString()).toBe("2026-11-11T22:59:59.999Z");
  });

  it("handles the 23-hour spring-forward day", () => {
    const d = new Date("2026-03-29T12:00:00Z");
    expect(dayStart(d).toISOString()).toBe("2026-03-28T23:00:00.000Z");
    expect(dayEnd(d).toISOString()).toBe("2026-03-29T21:59:59.999Z");
  });

  it("handles the 25-hour fall-back day", () => {
    const d = new Date("2026-10-25T12:00:00Z");
    expect(dayStart(d).toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(dayEnd(d).toISOString()).toBe("2026-10-25T22:59:59.999Z");
  });

  it("keeps the instant inside its own day", () => {
    const d = new Date("2026-06-15T22:30:00Z");
    expect(dayKey(d)).toBe("2026-06-16");
    expect(dayStart(d).getTime()).toBeLessThanOrEqual(d.getTime());
    expect(dayEnd(d).getTime()).toBeGreaterThanOrEqual(d.getTime());
  });
});

describe("formatDay", () => {
  const now = new Date("2026-11-12T10:00:00Z");

  it("schreibt Tag und Monat in der Sprache der Oberfläche", () => {
    expect(formatDay("2026-12-22", "de", now)).toBe("22. Dezember");
    expect(formatDay("2026-12-22", "en", now)).toBe("22 December");
  });

  it("nennt das Jahr nur, wenn es nicht das laufende ist", () => {
    expect(formatDay("2027-01-14", "de", now)).toBe("14. Januar 2027");
    expect(formatDay("2027-01-14", "en", now)).toBe("14 January 2027");
  });
});

describe("formatDate", () => {
  it("schreibt den Tag numerisch in der Reihenfolge der Sprache", () => {
    expect(formatDate("2026-01-05", "de")).toBe("05.01.2026");
    expect(formatDate("2026-01-05", "en")).toBe("05/01/2026");
  });

  it("nennt das Jahr immer, auch im laufenden", () => {
    expect(formatDate("2026-12-31", "de")).toBe("31.12.2026");
  });
});

describe("Datumsformate", () => {
  it("legen bei wiederholten Aufrufen keinen neuen Formatter an", () => {
    const now = new Date("2026-11-12T10:00:00Z");
    const created = vi.spyOn(Intl, "DateTimeFormat");
    try {
      for (const locale of ["de", "en"] as const) {
        formatDay("2026-12-22", locale, now);
        formatDay("2027-01-14", locale, now);
        formatDate("2026-01-05", locale);
      }
      expect(created).not.toHaveBeenCalled();
    } finally {
      created.mockRestore();
    }
  });
});

describe("formatWeekdayDay", () => {
  it("schreibt Wochentag, Tag und Monat in der Sprache der Oberfläche", () => {
    expect(formatWeekdayDay("2026-12-02", "de")).toBe("Mi., 2. Dezember");
    expect(formatWeekdayDay("2026-12-02", "en")).toBe("Wed 2 December");
  });
});
