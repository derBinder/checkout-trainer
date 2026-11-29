// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { NewPasswordField } from "./new-password-field";

function wrapper({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="de">{children}</I18nProvider>;
}

function field() {
  return screen.getByLabelText("Passwort") as HTMLInputElement;
}

describe("NewPasswordField", () => {
  it("zeigt die Stärke zur Eingabe und reicht Eingaben weiter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <label htmlFor="pw">Passwort</label>
        <NewPasswordField id="pw" name="password" aria-describedby="pw-hint" onChange={onChange} />
      </>,
      { wrapper },
    );
    expect(screen.getByText("Mindestens 10 Zeichen.")).toBeTruthy();
    expect(field().autocomplete).toBe("new-password");
    expect(field().minLength).toBe(10);
    expect(field().required).toBe(true);

    await user.type(field(), "kurz");

    expect(onChange).toHaveBeenCalledTimes(4);
    expect(screen.queryByText("Mindestens 10 Zeichen.")).toBeNull();
    // Die Beschreibung des Felds ist der Hinweis der Stärke.
    const hint = document.getElementById(field().getAttribute("aria-describedby")!);
    expect(hint?.textContent).toContain("Schwach");
  });

  it("startet nach dem Neu-Einhängen leer und verborgen", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <>
        <label htmlFor="pw">Passwort</label>
        <NewPasswordField key={0} id="pw" name="password" />
      </>,
      { wrapper },
    );
    await user.type(field(), "korrekt-pferd-batterie");
    await user.click(screen.getByRole("button", { name: "Passwort anzeigen" }));
    expect(field().type).toBe("text");

    rerender(
      <>
        <label htmlFor="pw">Passwort</label>
        <NewPasswordField key={1} id="pw" name="password" />
      </>,
    );

    expect(field().value).toBe("");
    expect(field().type).toBe("password");
    expect(screen.getByText("Mindestens 10 Zeichen.")).toBeTruthy();
  });
});
