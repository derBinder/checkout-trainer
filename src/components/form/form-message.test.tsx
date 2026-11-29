// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormMessage } from "./form-message";

describe("FormMessage", () => {
  it("hält die Statusregion auch ohne Meldung bereit", () => {
    render(<FormMessage message={null} />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("schreibt einen Erfolg in dieselbe Statusregion", () => {
    const { rerender } = render(<FormMessage message={null} />);
    const status = screen.getByRole("status");
    rerender(<FormMessage message={{ text: "Gespeichert.", ok: true }} />);
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("Gespeichert.");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("kündigt einen Fehler als Alarm an und lässt die Statusregion leer", () => {
    render(<FormMessage message={{ text: "Keine Verbindung.", ok: false }} />);
    expect(screen.getByRole("alert").textContent).toBe("Keine Verbindung.");
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
