"use client";

import {
  type ChangeEventHandler,
  type FocusEventHandler,
  useCallback,
  useId,
  useReducer,
} from "react";
import { useDictionary } from "@/i18n/client";
import {
  fieldErrorsReducer,
  initialFieldErrors,
} from "@/lib/validation/field-errors";
import { validateField, type ValidationKey } from "@/lib/validation/schemas";
import {
  describedBy,
  type FieldSpec,
  firstInvalidField,
  leavesField,
  validateFormData,
} from "./form-values";

type FieldProps = {
  onBlur: FocusEventHandler<HTMLInputElement>;
  onChange: ChangeEventHandler<HTMLInputElement>;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/**
 * Hinweise je Feld: erst nach dem Verlassen oder Abschicken, danach bei jeder
 * Eingabe neu. `fields` muss in Formularreihenfolge stehen und darf sich
 * zwischen zwei Renderdurchläufen nicht ändern (Konstante außerhalb der Komponente).
 */
export function useFieldErrors(fields: FieldSpec[]) {
  const [state, dispatch] = useReducer(fieldErrorsReducer, initialFieldErrors);
  const prefix = useId();
  const t = useDictionary();
  // Der Zustand hält Schlüssel; die Formulare zeigen den Text der aktuellen Sprache.
  const errors: Record<string, string | null> = {};
  for (const [name, key] of Object.entries(state.errors)) {
    errors[name] = key === null ? null : t.validation[key as ValidationKey];
  }

  // Ohne useCallback: fieldProps baut die Handler ohnehin bei jedem Render neu.
  const errorId = (name: string) => `${prefix}-${name}-error`;

  function validate(name: string, value: string) {
    const spec = fields.find((field) => field.name === name);
    return spec ? validateField(spec.schema, value) : null;
  }

  /** `descriptionId`: eine vorhandene Beschreibung, die zusätzlich verknüpft wird. */
  function fieldProps(name: string, descriptionId?: string): FieldProps {
    const error = state.errors[name] ?? null;
    return {
      onBlur: (event) => {
        const related =
          event.relatedTarget instanceof Element ? event.relatedTarget : null;
        if (!leavesField(event.currentTarget.id, related)) return;
        dispatch({
          type: "blur",
          name,
          error: validate(name, event.currentTarget.value),
        });
      },
      onChange: (event) =>
        dispatch({
          type: "change",
          name,
          error: validate(name, event.currentTarget.value),
        }),
      "aria-invalid": error !== null,
      "aria-describedby": describedBy(
        descriptionId,
        errorId(name),
        error !== null,
      ),
    };
  }

  /** Liest die Werte aus dem Formular selbst, damit auch Autofill zählt. */
  function validateForm(form: HTMLFormElement): boolean {
    const errors = validateFormData(fields, new FormData(form));
    dispatch({ type: "submit", errors });
    const first = firstInvalidField(fields, errors);
    if (first === null) return true;
    const element = form.elements.namedItem(first);
    if (element instanceof HTMLElement) element.focus();
    return false;
  }

  // Stabil: useResetOnHide führt es als Abhängigkeit seines Layout-Effekts.
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  return { errors, fieldProps, errorId, validateForm, reset };
}
