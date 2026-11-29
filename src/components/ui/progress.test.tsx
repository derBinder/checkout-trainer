// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Progress } from "./progress";

describe("Progress", () => {
  it("zeigt den Fortschritt für Screenreader", () => {
    render(<Progress value={3} max={5} aria-label="Karten" />);
    const bar = screen.getByRole("progressbar", { name: "Karten" });
    expect(bar.getAttribute("aria-valuenow")).toBe("3");
    expect(bar.getAttribute("aria-valuemax")).toBe("5");
  });
});
