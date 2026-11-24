"use client";
// Client Component: guarda o estado de envio do "Aceitar", o formulário da cor (React Hook Form)
// e troca a confirmação pelo aviso de recusa quando o convite deixa de valer antes do aceite.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { acceptInvite } from "@/features/couple/actions";
import { InviteRefusal } from "@/features/couple/components/invite-refusal";
import { ColorSelect } from "@/features/profile/components/color-select";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { HOME_PATH } from "@/lib/app-routes";
import { applyFieldErrors, runAction } from "@/lib/handle-action-result";
import type { UserColor } from "@/lib/user-color";

type InviteConfirmationProps = {
  token: string;
  /** Quem convidou: nome (ou email) e iniciais; sem foto antes do casal (research R10). */
  inviter: { displayName: string; initials: string; color: UserColor };
  /** Cor atual de quem abriu o link: se for igual à de quem convidou, é preciso escolher outra */
  viewerColor: UserColor;
};

type ColorFormValues = { color?: UserColor };

/** Tela de confirmação do convite (feature 011, FR-008): "Aceitar" forma o casal; "Agora não" volta. */
export function InviteConfirmation({ token, inviter, viewerColor }: InviteConfirmationProps) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [refusalKey, setRefusalKey] = useState<string | null>(null);
  const homeHref = localizedPath(HOME_PATH);

  // Cores iguais (feature 013, FR-009): quem aceita escolhe outra antes de aceitar
  const needsColor = viewerColor === inviter.color;
  const { handleSubmit, setError, control, formState: { errors } } = useForm<ColorFormValues>();
  const chosenColor = useWatch({ control, name: "color" });

  const accept = handleSubmit(async (values) => {
    setPending(true);
    setErrorKey(null);
    const outcome = await runAction(
      () => acceptInvite(needsColor ? { token, locale, color: values.color } : { token, locale }),
      {
        router,
        onValidationError: ({ color, ...rest }) => {
          if (color?.[0]) applyFieldErrors({ color }, setError);
          if (rest.invite?.[0] || !color) setRefusalKey(rest.invite?.[0] ?? "couple.errors.invalid");
        },
      },
    );
    // No sucesso a navegação para a aba Casal já está em andamento: o botão fica desabilitado
    if (!outcome.ok) {
      setPending(false);
      setErrorKey(outcome.messageKey);
    }
  });

  if (refusalKey) {
    return <InviteRefusal message={t(refusalKey)} homeLabel={t("couple.confirm.goHome")} homeHref={homeHref} />;
  }

  return (
    <form
      onSubmit={accept}
      noValidate
      aria-labelledby="invite-confirmation-title"
      className="flex flex-col items-center gap-5 text-center"
    >
      <UserAvatar avatarUrl={null} initials={inviter.initials} alt="" size="lg" color={inviter.color} />
      <div className="flex flex-col gap-2">
        <h2 id="invite-confirmation-title" className="text-xl font-semibold tracking-tight">
          {t("couple.confirm.title", { name: inviter.displayName })}
        </h2>
        <p className="text-muted-foreground">{t("couple.confirm.description")}</p>
      </div>
      {needsColor && (
        <div className="flex w-full flex-col gap-3 text-left">
          <p className="text-center text-sm text-muted-foreground">{t("couple.confirm.chooseColor")}</p>
          <Controller
            name="color"
            control={control}
            render={({ field }) => (
              <ColorSelect
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                unavailable={{
                  color: inviter.color,
                  label: t("profile.color.partnerLabel", { name: inviter.displayName }),
                }}
                errorMessage={errors.color?.message}
              />
            )}
          />
        </div>
      )}
      {errorKey && (
        <p role="alert" className="w-full rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
          {t(errorKey)}
        </p>
      )}
      <div className="flex w-full flex-col gap-2">
        <Button type="submit" className="w-full" disabled={pending || (needsColor && !chosenColor)}>
          {pending ? t("couple.confirm.accepting") : t("couple.confirm.accept")}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href={homeHref}>{t("couple.confirm.later")}</Link>
        </Button>
      </div>
    </form>
  );
}
