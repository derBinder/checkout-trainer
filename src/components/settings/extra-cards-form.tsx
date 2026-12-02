"use client";

import { useId, useState } from "react";
import { updateExtraCards } from "@/app/[lang]/(app)/settings/actions";
import { FormMessage } from "@/components/form/form-message";
import { useActionMessage } from "@/components/form/use-action-message";
import { SWITCH_HINT, SWITCH_LABEL, SWITCH_ROW, SWITCH_TEXT } from "@/components/switch-row";
import { Switch } from "@/components/ui/switch";
import { useDictionary } from "@/i18n/client";
import { EXTRA_CARD_COUNTS, EXTRA_KINDS, type ExtraCards, type ExtraKind } from "@/lib/extra-cards";
import { EXTRA_LIST } from "./settings-parts";

/**
 * Die drei Schalter der Zusatzkarten. Jeder speichert beim Umlegen; solange
 * gespeichert wird, sind alle gesperrt. Klappt es nicht, springt der Schalter zurück.
 */
export function ExtraCardsSwitches({ initial }: { initial: ExtraCards }) {
  const t = useDictionary();
  const id = useId();
  const [values, setValues] = useState(initial);
  const { message, pending, run } = useActionMessage();

  function change(kind: ExtraKind, on: boolean) {
    if (pending) return;
    setValues((v) => ({ ...v, [kind]: on }));
    run(
      () => updateExtraCards(kind, on),
      t.settings.extraCards.saved,
      () => setValues((v) => ({ ...v, [kind]: !on })),
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={EXTRA_LIST}>
        {EXTRA_KINDS.map((kind) => {
          const copy = t.settings.extraCards.kinds[kind];
          return (
            <label key={kind} className={SWITCH_ROW}>
              <span className={SWITCH_TEXT}>
                <span id={`${id}-${kind}`} className={SWITCH_LABEL}>
                  {copy.label}
                </span>
                <span id={`${id}-${kind}-hint`} className={SWITCH_HINT}>
                  {copy.hint(EXTRA_CARD_COUNTS[kind])}
                </span>
              </span>
              <Switch
                checked={values[kind]}
                disabled={pending}
                onCheckedChange={(on) => change(kind, on)}
                aria-labelledby={`${id}-${kind}`}
                aria-describedby={`${id}-${kind}-hint`}
              />
            </label>
          );
        })}
      </div>
      <FormMessage message={message} />
    </div>
  );
}
