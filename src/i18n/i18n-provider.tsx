"use client";
// Client Component: Client Components não leem next/root-params nem carregam o dicionário no
// servidor; o contexto entrega textos, idioma e moeda sem passar props por toda a árvore.

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries/pt-BR";
import { localizePath } from "@/i18n/locale-routing";
import type { Locale } from "@/i18n/locales";
import { createTranslator, type Translator } from "@/i18n/translator";
import type { Currency } from "@/lib/currency";

const I18nContext = createContext<Translator | null>(null);

type I18nProviderProps = {
  locale: Locale;
  dictionary: Dictionary;
  currency: Currency;
  children: ReactNode;
};

export function I18nProvider({ locale, dictionary, currency, children }: I18nProviderProps) {
  const value = useMemo(
    () => createTranslator(locale, dictionary, currency),
    [locale, dictionary, currency],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Textos e formatação do idioma e da moeda atuais. */
export function useI18n(): Translator {
  const value = useContext(I18nContext);
  if (!value) {
    throw new Error("useI18n precisa estar dentro de um I18nProvider.");
  }
  return value;
}

/** Monta caminhos internos no idioma atual (ex.: "/profile" → "/en-US/profile"). */
export function useLocalizedPath(): (path: string) => string {
  const { locale } = useI18n();
  return (path: string) => localizePath(locale, path);
}
