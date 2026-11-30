// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useResetOnHide } from "./use-reset-on-hide";

/** Ein Eingabefeld mit eigenem Zustand: Er geht nur beim Neu-Einhängen verloren. */
function Remembers() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      {`Klicks ${count}`}
    </button>
  );
}

function TestForm({ resetErrors, onHide }: { resetErrors: () => void; onHide: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [note, setNote] = useState("");
  const { fieldsKey, clear } = useResetOnHide(
    resetErrors,
    () => {
      setNote("");
      onHide();
    },
    formRef,
  );
  return (
    <form ref={formRef}>
      <label>
        Name
        <input name="name" onChange={(event) => setNote(event.currentTarget.value)} />
      </label>
      <p>{`Notiz ${note}`}</p>
      <Remembers key={fieldsKey} />
      <button type="button" onClick={clear}>
        Leeren
      </button>
    </form>
  );
}

function tree(mode: "visible" | "hidden", resetErrors: () => void, onHide: () => void) {
  return (
    <Activity mode={mode}>
      <TestForm resetErrors={resetErrors} onHide={onHide} />
    </Activity>
  );
}

describe("useResetOnHide", () => {
  it("setzt beim Verbergen Formular, Hinweise, Schlüssel und eigenen Zustand zurück", async () => {
    const user = userEvent.setup();
    const resetErrors = vi.fn();
    const onHide = vi.fn();
    const { rerender } = render(tree("visible", resetErrors, onHide));
    await user.type(screen.getByLabelText("Name"), "Erika");
    await user.click(screen.getByRole("button", { name: "Klicks 0" }));
    // Neue Inline-Callbacks bei jedem Render lösen keinen Reset aus.
    expect(onHide).not.toHaveBeenCalled();
    expect(screen.getByText("Notiz Erika")).toBeTruthy();

    rerender(tree("hidden", resetErrors, onHide));
    rerender(tree("visible", resetErrors, onHide));

    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "Klicks 0" })).toBeTruthy();
    expect(screen.getByText("Notiz")).toBeTruthy();
    expect(resetErrors).toHaveBeenCalledTimes(1);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("leert auf Wunsch genauso, ohne dass die Seite verborgen wird", async () => {
    const user = userEvent.setup();
    const resetErrors = vi.fn();
    const onHide = vi.fn();
    render(tree("visible", resetErrors, onHide));
    await user.type(screen.getByLabelText("Name"), "Erika");
    await user.click(screen.getByRole("button", { name: "Klicks 0" }));

    await user.click(screen.getByRole("button", { name: "Leeren" }));

    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "Klicks 0" })).toBeTruthy();
    expect(screen.getByText("Notiz")).toBeTruthy();
    expect(resetErrors).toHaveBeenCalledTimes(1);
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it("kommt ohne Formular aus", () => {
    const onHide = vi.fn();
    function NoForm({ mode }: { mode: "visible" | "hidden" }) {
      return (
        <Activity mode={mode}>
          <Inner />
        </Activity>
      );
    }
    function Inner() {
      const { fieldsKey } = useResetOnHide(() => {}, onHide);
      return <p>{`Schlüssel ${fieldsKey}`}</p>;
    }
    const { rerender } = render(<NoForm mode="visible" />);
    rerender(<NoForm mode="hidden" />);
    rerender(<NoForm mode="visible" />);
    expect(onHide).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Schlüssel 1")).toBeTruthy();
  });
});
