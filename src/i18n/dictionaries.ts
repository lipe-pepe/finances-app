import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { cache } from "react";
import { loadDictionary } from "@/i18n/load-dictionary";
import { localizePath } from "@/i18n/locale-routing";
import { hasLocale, type Locale } from "@/i18n/locales";
import { createTranslator, type Translator } from "@/i18n/translator";
import { getProfile } from "@/features/profile/queries";
import { getCurrentUserId } from "@/lib/auth";
import { DEFAULT_CURRENCY, type Currency } from "@/lib/currency";

// Acesso ao idioma e aos textos em Server Components (feature 008, research R3/R4). O idioma vem
// do segmento [lang] via next/root-params, que não funciona em Client Components nem em Server
// Actions (por isso o cliente usa o I18nProvider e as actions recebem o campo "locale").

/** Idioma da requisição; um segmento inválido vira 404 (o proxy já evita esse caso). */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!hasLocale(value)) {
    notFound();
  }
  return value;
}

/** Dicionário do idioma da requisição. */
export async function getDictionary() {
  return loadDictionary(await getLocale());
}

/**
 * Usuário logado da requisição, uma consulta ao Supabase Auth por requisição. Usado pela moeda e
 * pela gravação do último idioma no layout (feature 026), sem uma segunda ida ao Auth.
 */
export const getRequestUserId = cache(async (): Promise<string | null> => getCurrentUserId());

/** Moeda do usuário logado (FR-019); sem sessão (ex.: login), a moeda padrão. */
const getRequestCurrency = cache(async (): Promise<Currency> => {
  const userId = await getRequestUserId();
  if (!userId) {
    return DEFAULT_CURRENCY;
  }
  return (await getProfile(userId)).currency;
});

export type ServerI18n = Translator & {
  /** Caminho interno no idioma da requisição (ex.: "/planning" → "/en-US/planning"). */
  localizePath: (path: string) => string;
};

/** Textos, formatação e links do idioma e da moeda da requisição, uma vez por requisição. */
export const getI18n = cache(async (): Promise<ServerI18n> => {
  const locale = await getLocale();
  const [dictionary, currency] = await Promise.all([
    loadDictionary(locale),
    getRequestCurrency(),
  ]);
  return {
    ...createTranslator(locale, dictionary, currency),
    localizePath: (path) => localizePath(locale, path),
  };
});
