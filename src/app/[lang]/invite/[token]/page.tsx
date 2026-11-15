import { Wallet } from "lucide-react";
import { InviteConfirmation } from "@/features/couple/components/invite-confirmation";
import { InviteRefusal } from "@/features/couple/components/invite-refusal";
import { previewPartnerInvite } from "@/features/couple/invites";
import { getI18n } from "@/i18n/dictionaries";
import { localizePath } from "@/i18n/locale-routing";
import { APP_NAME } from "@/lib/app-name";
import { HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";
import { inviteErrorMessageKey } from "@/lib/invite-path";

type InvitePageProps = {
  params: Promise<{ lang: string; token: string }>;
};

/**
 * Tela do convite de parceiro (feature 011, FR-008/FR-010, research R3). Só lê: abrir o link (ou a
 * prévia de um app de mensagens) nunca forma casal; o aceite é o POST do "Aceitar". Sem sessão, o
 * proxy já levou ao login com o convite como destino.
 */
export default async function InvitePage({ params }: InvitePageProps) {
  const [userId, { token }, { locale, t }] = await Promise.all([requireUserId(), params, getI18n()]);
  const preview = await previewPartnerInvite(userId, token);

  return (
    <main className="flex min-h-svh flex-1 items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-7">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground"
          >
            <Wallet className="size-6" strokeWidth={2.2} />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">{APP_NAME}</h1>
        </div>
        <div className="rounded-xl border bg-card p-6">
          {preview.ok ? (
            <InviteConfirmation token={token} inviter={preview.inviter} viewerColor={preview.viewerColor} />
          ) : (
            <InviteRefusal
              message={t(inviteErrorMessageKey(preview.error))}
              homeLabel={t("couple.confirm.goHome")}
              homeHref={localizePath(locale, HOME_PATH)}
            />
          )}
        </div>
      </div>
    </main>
  );
}
