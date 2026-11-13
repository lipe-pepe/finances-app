import type { Dictionary } from "@/i18n/dictionaries/pt-BR";
import type { Locale } from "@/i18n/locales";

// Carrega só o dicionário do idioma pedido (import dinâmico, como no guia do Next.js).
const loaders: Record<Locale, () => Promise<Dictionary>> = {
  "pt-BR": () => import("@/i18n/dictionaries/pt-BR").then((module) => module.ptBR),
  "en-US": () => import("@/i18n/dictionaries/en-US").then((module) => module.enUS),
};

export function loadDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
