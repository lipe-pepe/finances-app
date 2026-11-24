"use client";
// Client Component: o formulário de login precisa de estado interativo (React Hook Form,
// validação em tempo real e estado de envio), o que não é possível no servidor.

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/password-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/features/auth/actions";
import { signInSchema, type SignInInput } from "@/features/auth/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";

type LoginFormProps = {
  /** Link de convite para onde voltar depois de entrar (feature 011). */
  next?: string;
};

export function LoginForm({ next }: LoginFormProps = {}) {
  const router = useRouter();
  const { t } = useI18n();
  const [formMessage, setFormMessage] = useState<string | null>(null);
  // Login certo: o redirect() está em andamento e o botão fica em "Entrando…" até a Home abrir
  const [navigating, setNavigating] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema, undefined, { raw: true }),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormMessage(null);
    const outcome = await runAction(() => signIn(next ? { ...values, next } : values), {
      router,
      onValidationError: (fieldErrors) => applyFieldErrors(fieldErrors, setError),
    });
    if (outcome.navigating) {
      setNavigating(true);
      return;
    }
    setFormMessage(outcome.messageKey);
  });
  const busy = isSubmitting || navigating;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">{t("auth.email")}</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        <FormFieldError id="email-error" message={errors.email?.message} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">{t("auth.password")}</Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
        <FormFieldError id="password-error" message={errors.password?.message} />
      </div>
      {formMessage && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
          {t(formMessage)}
        </p>
      )}
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? t("auth.submitting") : t("auth.submit")}
      </Button>
    </form>
  );
}
