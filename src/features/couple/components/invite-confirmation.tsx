"use client";
// Client Component: guarda o estado de envio do "Aceitar" e troca a confirmação pelo aviso de
// recusa quando o convite deixa de valer antes do aceite.

import { DEFAULT_USER_COLOR } from "@/lib/user-color";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { acceptInvite } from "@/features/couple/actions";
import { InviteRefusal } from "@/features/couple/components/invite-refusal";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { useI18n, useLocalizedPath } from "@/i18n/i18n-provider";
import { HOME_PATH } from "@/lib/app-routes";
import { runAction } from "@/lib/handle-action-result";

type InviteConfirmationProps = {
  token: string;
  /** Quem convidou: nome (ou email) e iniciais; sem foto antes do casal (research R10). */
  inviter: { displayName: string; initials: string };
};

/** Tela de confirmação do convite (feature 011, FR-008): "Aceitar" forma o casal; "Agora não" volta. */
export function InviteConfirmation({ token, inviter }: InviteConfirmationProps) {
  const { t, locale } = useI18n();
  const localizedPath = useLocalizedPath();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [refusalKey, setRefusalKey] = useState<string | null>(null);
  const homeHref = localizedPath(HOME_PATH);

  async function accept() {
    setPending(true);
    setErrorKey(null);
    const outcome = await runAction(() => acceptInvite({ token, locale }), {
      router,
      onValidationError: (fieldErrors) => setRefusalKey(fieldErrors.invite?.[0] ?? "couple.errors.invalid"),
    });
    // No sucesso a navegação para a aba Casal já está em andamento: o botão fica desabilitado
    if (!outcome.ok) {
      setPending(false);
      setErrorKey(outcome.messageKey);
    }
  }

  if (refusalKey) {
    return <InviteRefusal message={t(refusalKey)} homeLabel={t("couple.confirm.goHome")} homeHref={homeHref} />;
  }

  return (
    <section aria-labelledby="invite-confirmation-title" className="flex flex-col items-center gap-5 text-center">
      <UserAvatar avatarUrl={null} initials={inviter.initials} alt="" size="lg" color={DEFAULT_USER_COLOR} />
      <div className="flex flex-col gap-2">
        <h2 id="invite-confirmation-title" className="text-xl font-semibold tracking-tight">
          {t("couple.confirm.title", { name: inviter.displayName })}
        </h2>
        <p className="text-muted-foreground">{t("couple.confirm.description")}</p>
      </div>
      {errorKey && (
        <p role="alert" className="w-full rounded-lg bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
          {t(errorKey)}
        </p>
      )}
      <div className="flex w-full flex-col gap-2">
        <Button type="button" className="w-full" disabled={pending} onClick={() => void accept()}>
          {pending ? t("couple.confirm.accepting") : t("couple.confirm.accept")}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href={homeHref}>{t("couple.confirm.later")}</Link>
        </Button>
      </div>
    </section>
  );
}
