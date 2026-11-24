import { BackLink } from "@/components/back-link";
import type { Metadata } from "next";
import { getI18n } from "@/i18n/dictionaries";
import { AppHeader } from "@/features/planning/components/app-header";
import { Card } from "@/components/ui/card";
import { CurrencySelect } from "@/features/profile/components/currency-select";
import { ProfileEditor } from "@/features/profile/components/profile-editor";
import { getPartnerColor, getProfile } from "@/features/profile/queries";
import { APP_NAME } from "@/lib/app-name";
import { HOME_INDIVIDUAL_SEARCH, HOME_PATH } from "@/lib/app-routes";
import { requireUserId } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("profile.pageTitle", { app: APP_NAME }) };
}

// Página de perfil (feature 005): dados do usuário logado, renderizados no servidor a cada
// requisição. Sem sessão, o proxy redireciona para o login (FR-009). O cabeçalho não destaca
// nenhuma seção, pois o perfil é acessado pelo menu do avatar.
export default async function ProfilePage() {
  const userId = await requireUserId();
  const [profile, partner, { t, localizePath }] = await Promise.all([
    getProfile(userId),
    getPartnerColor(userId),
    getI18n(),
  ]);

  return (
    <>
      <AppHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 tablet:px-6 tablet:py-10">
        <BackLink href={`${localizePath(HOME_PATH)}${HOME_INDIVIDUAL_SEARCH}`} />
        <h1 className="text-3xl font-bold tracking-tight">{t("profile.title")}</h1>
        <ProfileEditor profile={profile} partner={partner} />
        {/* Moeda fora do formulário de nome e sobrenome, sempre editável (feature 008, FR-015) */}
        <Card className="p-6">
          <CurrencySelect currency={profile.currency} />
        </Card>
      </main>
    </>
  );
}
