// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { FormMessage } from "./form-message";
import { useActionMessage } from "./use-action-message";

function wrapper({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="de">{children}</I18nProvider>;
}

function Save({ action, undo }: { action: () => Promise<{ ok: boolean }>; undo?: () => void }) {
  const { message, pending, run, clear } = useActionMessage();
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => run(action, "Gespeichert.", undo)}>
        Speichern
      </button>
      <button type="button" onClick={clear}>
        Vergessen
      </button>
      <FormMessage message={message} />
    </div>
  );
}

function tree(mode: "visible" | "hidden", action: () => Promise<{ ok: boolean }>) {
  return (
    <Activity mode={mode}>
      <Save action={action} />
    </Activity>
  );
}

describe("useActionMessage", () => {
  it("meldet den Erfolg und sperrt, solange die Action läuft", async () => {
    let finish: (value: { ok: boolean }) => void = () => {};
    const action = vi.fn(() => new Promise<{ ok: boolean }>((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    render(<Save action={action} />, { wrapper });
    const button = screen.getByRole("button", { name: "Speichern" });
    await user.click(button);
    expect(button.hasAttribute("disabled")).toBe(true);
    await act(async () => finish({ ok: true }));
    expect(screen.getByRole("status").textContent).toBe("Gespeichert.");
    expect(button.hasAttribute("disabled")).toBe(false);
  });

  it("meldet ein Scheitern und macht die vorgezogene Änderung rückgängig", async () => {
    const undo = vi.fn();
    const user = userEvent.setup();
    render(<Save action={async () => ({ ok: false })} undo={undo} />, { wrapper });
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Das hat nicht geklappt. Versuche es erneut.",
    );
    expect(screen.getByRole("status").textContent).toBe("");
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it("meldet eine fehlende Verbindung und macht die Änderung rückgängig", async () => {
    const undo = vi.fn();
    const user = userEvent.setup();
    render(<Save action={() => Promise.reject(new Error("offline"))} undo={undo} />, { wrapper });
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Keine Verbindung. Versuche es erneut.",
    );
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it("vergisst die Meldung auf Wunsch und beim Verbergen", async () => {
    const user = userEvent.setup();
    const action = async () => ({ ok: true });
    const { rerender } = render(tree("visible", action), { wrapper });
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await screen.findByText("Gespeichert.");
    await user.click(screen.getByRole("button", { name: "Vergessen" }));
    expect(screen.getByRole("status").textContent).toBe("");

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await screen.findByText("Gespeichert.");
    rerender(tree("hidden", action));
    rerender(tree("visible", action));
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
