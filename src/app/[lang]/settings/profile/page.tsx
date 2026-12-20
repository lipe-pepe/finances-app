import type { Metadata } from "next";
import { getI18n } from "@/i18n/dictionaries";
import { Card } from "@/components/ui/card";
import { getEmailPreference } from "@/features/closing-emails/preferences";
import { ClosingEmailsToggle } from "@/features/closing-emails/components/closing-emails-toggle";
import { CurrencySelect } from "@/features/profile/components/currency-select";
import { ProfileEditor } from "@/features/profile/components/profile-editor";
import { getPartnerColor, getProfile } from "@/features/profile/queries";
import { SettingsShell } from "@/features/settings/components/settings-shell";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("settings.pageTitle", { app: APP_NAME }) };
}

// Seção Perfil das Configurações (feature 020, FR-005): o mesmo conteúdo da antiga página de perfil
// (feature 005), renderizado no servidor a cada requisição. Sem sessão, o proxy leva ao login.
export default async function SettingsProfilePage() {
  const userId = await requireUserId();
  const [profile, partner, emailPreference, { t }] = await Promise.all([
    getProfile(userId),
    getPartnerColor(userId),
    getEmailPreference(userId),
    getI18n(),
  ]);

  return (
    <SettingsShell active="profile">
      <ProfileEditor profile={profile} partner={partner} />
      {/* Moeda fora do formulário de nome e sobrenome, sempre editável (feature 008, FR-015) */}
      <Card className="p-6">
        <CurrencySelect currency={profile.currency} />
      </Card>
      {/* Emails de fechamento do mês (feature 026, FR-020): vale para os dois emails */}
      <Card className="p-6">
        <section aria-labelledby="emails-title" className="flex flex-col gap-3">
          <h2 id="emails-title" className="text-lg font-semibold">
            {t("settings.emails.title")}
          </h2>
          <ClosingEmailsToggle enabled={emailPreference.enabled} />
        </section>
      </Card>
    </SettingsShell>
  );
}
