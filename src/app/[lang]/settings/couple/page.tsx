import type { Metadata } from "next";
import { getI18n } from "@/i18n/dictionaries";
import { SettingsShell } from "@/features/settings/components/settings-shell";
import { APP_NAME } from "@/lib/app-name";
import { requireUserId } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("settings.pageTitle", { app: APP_NAME }) };
}

// Seção Casal das Configurações (feature 020): convite, parceria e divisão do casal
export default async function SettingsCouplePage() {
  await requireUserId();
  return <SettingsShell active="couple">{null}</SettingsShell>;
}
