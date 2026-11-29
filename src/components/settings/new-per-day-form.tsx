"use client";

import { createContext, use } from "react";
import { updateNewPerDay } from "@/app/[lang]/(app)/settings/actions";
import { FormMessage } from "@/components/form/form-message";
import { type FieldSpec } from "@/components/form/form-values";
import { useActionMessage } from "@/components/form/use-action-message";
import { useFieldErrors } from "@/components/form/use-field-errors";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useDictionary } from "@/i18n/client";
import { MAX_NEW_PER_DAY } from "@/lib/settings";
import { newPerDaySchema } from "@/lib/validation/schemas";

const FIELDS: FieldSpec[] = [{ name: "newPerDay", schema: newPerDaySchema }];

type FieldProps = ReturnType<ReturnType<typeof useFieldErrors>["fieldProps"]>;

/** Prüfung und Verknüpfungen des Formulars für das Eingabefeld, das mit dem gespeicherten Wert nachlädt. */
const NewPerDayFieldProps = createContext<FieldProps | null>(null);

/**
 * Formular „Neue Karten pro Tag" ohne den gespeicherten Wert: Beschriftung, Hinweis
 * und Knopf stehen sofort da. children ist der Platz für das Eingabefeld
 * (NewPerDayInput), das mit dem gespeicherten Wert nachlädt.
 */
export function NewPerDayForm({ children }: { children: React.ReactNode }) {
  const t = useDictionary();
  // Beim Zurückkehren (Activity) ist die Rückmeldung weg, eine ungespeicherte Eingabe bleibt.
  const { message, pending, run, clear } = useActionMessage();
  const { errors, fieldProps, errorId, validateForm } = useFieldErrors(FIELDS);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Das Feld lädt noch: nichts zu speichern.
    if (!event.currentTarget.elements.namedItem("newPerDay")) return;
    clear();
    if (!validateForm(event.currentTarget)) return;
    const value = Number(
      String(new FormData(event.currentTarget).get("newPerDay")).trim(),
    );
    run(() => updateNewPerDay(value), t.settings.newPerDay.saved);
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-8"
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="newPerDay">{t.settings.newPerDay.label}</FieldLabel>
          <NewPerDayFieldProps value={fieldProps("newPerDay", "newPerDay-hint")}>
            {children}
          </NewPerDayFieldProps>
          <FieldDescription id="newPerDay-hint">
            {t.settings.newPerDay.hint(MAX_NEW_PER_DAY)}
          </FieldDescription>
          <FieldError id={errorId("newPerDay")}>{errors.newPerDay}</FieldError>
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-3">
        <Button type="submit" variant="secondary" size="xl" disabled={pending}>
          {t.settings.newPerDay.save}
        </Button>
        <FormMessage message={message} />
      </div>
    </form>
  );
}

/** Das Eingabefeld mit dem gespeicherten Wert; steht nur innerhalb von NewPerDayForm. */
export function NewPerDayInput({ initial }: { initial: number }) {
  const fieldProps = use(NewPerDayFieldProps);
  return (
    <Input
      id="newPerDay"
      name="newPerDay"
      type="number"
      inputMode="numeric"
      min={0}
      max={MAX_NEW_PER_DAY}
      step={1}
      defaultValue={initial}
      required
      {...fieldProps}
    />
  );
}
