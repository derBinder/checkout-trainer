"use client";

import { useRef, useState } from "react";
import { authRequest } from "@/components/auth/auth-error";
import { FormMessage, type Message } from "@/components/form/form-message";
import { type FieldSpec } from "@/components/form/form-values";
import { PasswordInput } from "@/components/form/password-input";
import { NewPasswordField } from "@/components/form/new-password-field";
import { useFieldErrors } from "@/components/form/use-field-errors";
import { useResetOnHide } from "@/components/form/use-reset-on-hide";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { useDictionary } from "@/i18n/client";
import { authClient } from "@/lib/auth/client";
import {
  currentPasswordSchema,
  newPasswordSchema,
} from "@/lib/validation/schemas";

const FIELDS: FieldSpec[] = [
  { name: "currentPassword", schema: currentPasswordSchema },
  { name: "newPassword", schema: newPasswordSchema },
];

export function ChangePasswordForm() {
  const t = useDictionary();
  const [message, setMessage] = useState<Message>(null);
  const [pending, setPending] = useState(false);
  const { errors, fieldProps, errorId, validateForm, reset } =
    useFieldErrors(FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  // Next.js hält die Seite beim Verlassen mit ihrem Zustand vor (Activity). Nach
  // einem erfolgreichen Ändern leert `clear` die Felder genauso.
  const { fieldsKey, clear } = useResetOnHide(
    reset,
    () => {
      setMessage(null);
      setPending(false);
    },
    formRef,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateForm(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage(null);
    const error = await authRequest(
      () =>
        authClient.changePassword({
          currentPassword: String(form.get("currentPassword")),
          newPassword: String(form.get("newPassword")),
          revokeOtherSessions: true,
        }),
      t.auth,
    );
    if (error) {
      setMessage({ text: error, ok: false });
    } else {
      clear();
      setMessage({ text: t.settings.password.changed, ok: true });
    }
    setPending(false);
  }

  return (
    <form
      ref={formRef}
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-8"
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="currentPassword">{t.settings.password.current}</FieldLabel>
          <PasswordInput
            key={fieldsKey}
            id="currentPassword"
            name="currentPassword"
            autoComplete="current-password"
            required
            {...fieldProps("currentPassword")}
          />
          <FieldError id={errorId("currentPassword")}>
            {errors.currentPassword}
          </FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="newPassword">{t.settings.password.new}</FieldLabel>
          <NewPasswordField
            key={fieldsKey}
            id="newPassword"
            name="newPassword"
            {...fieldProps("newPassword", "newPassword-hint")}
          />
          <FieldError id={errorId("newPassword")}>
            {errors.newPassword}
          </FieldError>
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-3">
        <Button type="submit" variant="secondary" size="xl" disabled={pending}>
          {t.settings.password.submit}
        </Button>
        <FormMessage message={message} />
      </div>
    </form>
  );
}
