// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { dictionaryFor } from "@/i18n/dictionaries";
import { PublicFooter } from "./public-footer";

describe("PublicFooter", () => {
  it("verlinkt die Rechtsseiten in der Sprache aus den Props und zeigt den Schalter", () => {
    // Nur der Sprachschalter ist eine Client-Insel und liest den Provider des Root-Layouts. Der Provider
    // steht bewusst auf Deutsch: Die Links dürfen nur der übergebenen Sprache folgen.
    render(
      <I18nProvider locale="de">
        <PublicFooter t={dictionaryFor("en").legal} locale="en" />
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "Imprint" }).getAttribute("href")).toBe("/en/imprint");
    expect(screen.getByRole("link", { name: "Privacy" }).getAttribute("href")).toBe("/en/privacy");
    expect(screen.getByText("DE")).toBeTruthy();
  });
});
