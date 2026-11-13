import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR, type Dictionary } from "@/i18n/dictionaries/pt-BR";
import { I18nProvider } from "@/i18n/i18n-provider";
import type { Locale } from "@/i18n/locales";
import { createTranslator } from "@/i18n/translator";
import type { Currency } from "@/lib/currency";

// Renderização de componentes com o I18nProvider (feature 008), em pt-BR/BRL por padrão.

export type I18nTestOptions = { locale?: Locale; currency?: Currency };

export function getTestDictionary(locale: Locale = "pt-BR"): Dictionary {
  return locale === "en-US" ? enUS : ptBR;
}

/** Tradutor igual ao dos componentes, para montar textos esperados nos testes. */
export function getTestTranslator({ locale = "pt-BR", currency = "BRL" }: I18nTestOptions = {}) {
  return createTranslator(locale, getTestDictionary(locale), currency);
}

export function I18nTestWrapper({
  locale = "pt-BR",
  currency = "BRL",
  children,
}: I18nTestOptions & { children: ReactNode }) {
  return (
    <I18nProvider locale={locale} dictionary={getTestDictionary(locale)} currency={currency}>
      {children}
    </I18nProvider>
  );
}

export function renderWithI18n(
  ui: ReactElement,
  { locale, currency, ...options }: I18nTestOptions & Omit<RenderOptions, "wrapper"> = {},
) {
  return render(ui, {
    ...options,
    wrapper: ({ children }) => (
      <I18nTestWrapper locale={locale} currency={currency}>
        {children}
      </I18nTestWrapper>
    ),
  });
}
