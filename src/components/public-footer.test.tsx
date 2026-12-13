// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { PublicFooter } from "./public-footer";

describe("PublicFooter", () => {
  it("zeigt nur den Sprachschalter", () => {
    render(
      <I18nProvider locale="de">
        <PublicFooter />
      </I18nProvider>,
    );
    expect(screen.getByRole("radiogroup", { name: "Sprache" })).toBeTruthy();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
