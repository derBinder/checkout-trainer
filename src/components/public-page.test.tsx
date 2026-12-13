// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { PublicPage } from "./public-page";

function renderPage() {
  // Der Sprachschalter in der Fußzeile liest den Provider des Root-Layouts.
  return render(
    <I18nProvider locale="de">
      <PublicPage title="Anmelden">
        <p>Inhalt</p>
      </PublicPage>
    </I18nProvider>,
  );
}

describe("PublicPage", () => {
  it("zeigt Überschrift, Inhalt und die Fußzeile mit dem Sprachschalter", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Anmelden" })).toBeTruthy();
    expect(screen.getByRole("main").textContent).toContain("Inhalt");
    expect(screen.getByRole("radiogroup", { name: "Sprache" })).toBeTruthy();
  });
});
