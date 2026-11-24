import type { Metadata } from "next";
import type { Locale } from "@/i18n/locales";
import type { Translator } from "@/i18n/translator";
import { APP_NAME } from "@/lib/app-name";

/**
 * Metadados do app (feature 019): título, descrição, nome para a tela inicial e prévia de link
 * (Open Graph). Não há imagem de prévia (clarificação da spec 019); por isso não é preciso
 * `metadataBase`, que o Next só exige para imagens com URL relativa.
 */
export function buildAppMetadata(t: Translator["t"], locale: Locale): Metadata {
  const description = t("metadata.description");
  return {
    title: APP_NAME,
    description,
    applicationName: APP_NAME,
    openGraph: {
      type: "website",
      siteName: APP_NAME,
      title: APP_NAME,
      description,
      // Formato do Open Graph: pt_BR, en_US
      locale: locale.replace("-", "_"),
    },
  };
}
