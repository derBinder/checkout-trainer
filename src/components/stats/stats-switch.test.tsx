// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { dictionaryFor } from "@/i18n/dictionaries";
import { StatsViewSwitch } from "./stats-parts";

describe("StatsViewSwitch", () => {
  it("verlinkt beide Ansichten und markiert die aktuelle", () => {
    render(<StatsViewSwitch current="history" locale="de" t={dictionaryFor("de").stats} />);
    screen.getByRole("navigation", { name: "Ansicht" });
    const overview = screen.getByRole("link", { name: "Stand" });
    const history = screen.getByRole("link", { name: "Verlauf" });
    expect(overview.getAttribute("href")).toBe("/de/stats");
    expect(overview.getAttribute("aria-current")).toBeNull();
    expect(history.getAttribute("href")).toBe("/de/stats/history");
    expect(history.getAttribute("aria-current")).toBe("page");
  });

  it("nutzt die Sprache in Text und Adresse", () => {
    render(<StatsViewSwitch current="overview" locale="en" t={dictionaryFor("en").stats} />);
    expect(screen.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "History" }).getAttribute("href")).toBe("/en/stats/history");
  });
});
