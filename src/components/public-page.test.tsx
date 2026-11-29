// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { dictionaryFor } from "@/i18n/dictionaries";
import { PublicPage } from "./public-page";

function renderPage() {
  // Der Sprachschalter in der Fußzeile liest den Provider des Root-Layouts.
  return render(
    <I18nProvider locale="de">
      <PublicPage title="Anmelden" legal={dictionaryFor("de").legal} locale="de">
        <p>Inhalt</p>
      </PublicPage>
    </I18nProvider>,
  );
}

describe("PublicPage", () => {
  it("zeigt Überschrift, Inhalt und die Fußzeile mit den Rechtsseiten", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Anmelden" })).toBeTruthy();
    expect(screen.getByRole("main").textContent).toContain("Inhalt");
    expect(screen.getByRole("link", { name: "Impressum" }).getAttribute("href")).toBe("/de/imprint");
  });
});
