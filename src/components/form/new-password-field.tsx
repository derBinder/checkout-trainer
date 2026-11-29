"use client";

import { useState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/constants";
import { PasswordInput } from "./password-input";
import { PasswordStrength } from "./password-strength";

/**
 * Feld für ein neues Passwort mit Stärke-Hinweis darunter. Der Hinweis trägt die
 * ID `${id}-hint`; das Formular verknüpft sie per `aria-describedby`. Zum Leeren
 * mit neuem `key` einhängen.
 */
export function NewPasswordField({
  onChange,
  ...props
}: React.ComponentProps<typeof PasswordInput> & { id: string }) {
  const [value, setValue] = useState("");
  return (
    <>
      <PasswordInput
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        required
        {...props}
        onChange={(event) => {
          onChange?.(event);
          setValue(event.currentTarget.value);
        }}
      />
      <PasswordStrength id={`${props.id}-hint`} value={value} />
    </>
  );
}
