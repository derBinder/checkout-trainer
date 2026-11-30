"use client";

import { useEffectEvent, useLayoutEffect, useState, type RefObject } from "react";

/**
 * Next.js hält eine verlassene Seite mit ihrem Zustand versteckt vor (Activity).
 * Ein Passwort soll dort nicht stehen bleiben: Beim Verbergen leert der Hook das
 * Formular und die Feldhinweise und gibt einen neuen Schlüssel aus, mit dem die
 * Passwortfelder neu einhängen und wieder verborgen starten. `onHide` setzt den
 * eigenen Zustand der Komponente zurück. `clear` macht dasselbe auf Wunsch.
 */
export function useResetOnHide(
  resetErrors: () => void,
  onHide: () => void,
  formRef?: RefObject<HTMLFormElement | null>,
) {
  const [fieldsKey, setFieldsKey] = useState(0);

  function clear() {
    formRef?.current?.reset();
    resetErrors();
    setFieldsKey((key) => key + 1);
    onHide();
  }

  // Effektereignis: `onHide` ist bei jedem Render neu und darf das Leeren nicht auslösen.
  const hide = useEffectEvent(onHide);

  useLayoutEffect(() => {
    const form = formRef?.current;
    return () => {
      form?.reset();
      resetErrors();
      setFieldsKey((key) => key + 1);
      hide();
    };
  }, [formRef, resetErrors]);

  return { fieldsKey, clear };
}
