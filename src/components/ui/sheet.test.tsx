// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./sheet";

function Example({ showCloseButton }: { showCloseButton?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Details
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent showCloseButton={showCloseButton} closeLabel="Schließen">
          <SheetHeader>
            <SheetTitle>Rest 40</SheetTitle>
            <SheetDescription>Direkt auf das Doppel.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  );
}

describe("Sheet", () => {
  it("öffnet mit Titel und Beschreibung und schließt über das Kreuz", async () => {
    const user = userEvent.setup();
    render(<Example />);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Details" }));
    const dialog = await screen.findByRole("dialog", { name: "Rest 40" });
    expect(dialog.getAttribute("data-side")).toBe("right");
    expect(within(dialog).getByText("Direkt auf das Doppel.")).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "Schließen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("verzichtet auf das Kreuz und schließt mit Escape", async () => {
    const user = userEvent.setup();
    render(<Example showCloseButton={false} />);
    await user.click(screen.getByRole("button", { name: "Details" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: "Schließen" })).toBeNull();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
