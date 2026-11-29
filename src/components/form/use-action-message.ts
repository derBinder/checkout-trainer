"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import { useDictionary } from "@/i18n/client";
import type { Message } from "./form-message";

/**
 * Speichern über eine Server Action mit Rückmeldung für FormMessage: Erfolg,
 * Ablehnung oder fehlende Verbindung. Die Rückmeldung bleibt beim Zurückkehren
 * auf die versteckt vorgehaltene Seite (Activity) nicht stehen.
 */
export function useActionMessage() {
  const t = useDictionary();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<Message>(null);

  useLayoutEffect(() => () => setMessage(null), []);

  /** `undo` nimmt eine vorgezogene Änderung zurück, wenn nicht gespeichert wurde. */
  function run(action: () => Promise<{ ok: boolean }>, saved: string, undo?: () => void) {
    setMessage(null);
    startTransition(async () => {
      try {
        const { ok } = await action();
        if (!ok) undo?.();
        setMessage(ok ? { text: saved, ok: true } : { text: t.auth.fallback, ok: false });
      } catch {
        undo?.();
        setMessage({ text: t.auth.noConnection, ok: false });
      }
    });
  }

  return { message, pending, run, clear: () => setMessage(null) };
}
