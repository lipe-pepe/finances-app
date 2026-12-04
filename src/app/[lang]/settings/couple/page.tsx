import type { Metadata } from "next";
import { getI18n } from "@/i18n/dictionaries";
import { CoupleSettings } from "@/features/couple-settings/components/couple-settings";
import { getCoupleSettings } from "@/features/couple-settings/queries";
import { SettingsShell } from "@/features/settings/components/settings-shell";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("settings.pageTitle", { app: APP_NAME }) };
}

// Seção Casal das Configurações (feature 020): convite, parceria e divisão do casal, lidos no
// servidor a cada requisição a partir do casal do usuário logado.
export default async function SettingsCouplePage() {
  const userId = await requireUserId();
  const settings = await getCoupleSettings(userId);
  return (
    <SettingsShell active="couple">
      <CoupleSettings settings={settings} />
    </SettingsShell>
  );
}
