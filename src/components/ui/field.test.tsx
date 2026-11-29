// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";

describe("Field", () => {
  it("gruppiert ein Feld mit Beschreibung in der gewählten Ausrichtung", () => {
    render(
      <Field orientation="horizontal">
        <FieldDescription>Hinweis</FieldDescription>
      </Field>,
    );
    const field = screen.getByText("Hinweis").closest("[data-slot=field]");
    expect(field?.getAttribute("role")).toBe("group");
    expect(field?.getAttribute("data-orientation")).toBe("horizontal");
  });

  it("verbindet die Beschriftung mit ihrem Feld", () => {
    render(
      <Field>
        <FieldLabel htmlFor="x">Rest</FieldLabel>
        <input id="x" />
      </Field>,
    );
    expect(screen.getByLabelText("Rest").id).toBe("x");
  });
});

describe("FieldError", () => {
  it("zeigt nichts ohne Inhalt und ohne Fehler", () => {
    const { container, rerender } = render(<FieldError />);
    expect(container.innerHTML).toBe("");
    rerender(<FieldError errors={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("bevorzugt eigenen Inhalt vor der Fehlerliste", () => {
    render(<FieldError errors={[{ message: "aus der Liste" }]}>Eigener Text</FieldError>);
    expect(screen.getByRole("alert").textContent).toBe("Eigener Text");
  });

  it("zeigt eine einzelne Meldung als Text, doppelte nur einmal", () => {
    render(<FieldError errors={[{ message: "Zu kurz." }, { message: "Zu kurz." }]} />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Zu kurz.");
    expect(alert.querySelector("ul")).toBeNull();
  });

  it("listet mehrere Meldungen auf und überspringt leere", () => {
    render(
      <FieldError
        errors={[{ message: "Zu kurz." }, undefined, { message: "Keine Zahl." }]}
      />,
    );
    const items = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual(["Zu kurz.", "Keine Zahl."]);
  });
});
