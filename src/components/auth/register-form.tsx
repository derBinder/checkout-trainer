"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { type FieldSpec } from "@/components/form/form-values";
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
import { Input } from "@/components/ui/input";
import { useDictionary, useLocalePath } from "@/i18n/client";
import { ROUTES } from "@/i18n/paths";
import { authClient } from "@/lib/auth/client";
import {
  emailSchema,
  nameSchema,
  newPasswordSchema,
  normalizeEmail,
} from "@/lib/validation/schemas";
import { authRequest } from "./auth-error";

const FIELDS: FieldSpec[] = [
  { name: "name", schema: nameSchema },
  { name: "email", schema: emailSchema },
  { name: "password", schema: newPasswordSchema },
];

export function RegisterForm() {
  const router = useRouter();
  const localePath = useLocalePath();
  const t = useDictionary();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const { errors, fieldProps, errorId, validateForm, reset } = useFieldErrors(FIELDS);
  const formRef = useRef<HTMLFormElement>(null);
  // Next.js hält die Seite nach der Registrierung versteckt vor (Activity).
  const { fieldsKey } = useResetOnHide(
    reset,
    () => {
      setError(null);
      setPending(false);
    },
    formRef,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateForm(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const message = await authRequest(
      () =>
        authClient.signUp.email({
          name: String(form.get("name")).trim(),
          email: normalizeEmail(String(form.get("email"))),
          password: String(form.get("password")),
        }),
      t.auth,
    );
    if (message) {
      setError(message);
      setPending(false);
      return;
    }
    router.replace(localePath(ROUTES.pending));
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
          <FieldLabel htmlFor="name">{t.signUp.name}</FieldLabel>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            {...fieldProps("name")}
          />
          <FieldError id={errorId("name")}>{errors.name}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="email">{t.signUp.email}</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            {...fieldProps("email")}
          />
          <FieldError id={errorId("email")}>{errors.email}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="password">{t.signUp.password}</FieldLabel>
          <NewPasswordField
            key={fieldsKey}
            id="password"
            name="password"
            {...fieldProps("password", "password-hint")}
          />
          <FieldError id={errorId("password")}>{errors.password}</FieldError>
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-3">
        <Button type="submit" size="xl" disabled={pending}>
          {t.signUp.submit}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
