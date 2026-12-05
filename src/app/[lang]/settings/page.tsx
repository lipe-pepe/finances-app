import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/dictionaries";
import { SETTINGS_SECTION_PATHS } from "@/lib/app-routes";

// /settings sem seção abre a seção Perfil (feature 020, research R1)
export default async function SettingsPage() {
  const { localizePath } = await getI18n();
  redirect(localizePath(SETTINGS_SECTION_PATHS.profile));
}
