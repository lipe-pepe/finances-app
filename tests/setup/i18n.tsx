import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR, type Dictionary } from "@/i18n/dictionaries/pt-BR";
import { I18nProvider } from "@/i18n/i18n-provider";
import { localizePath } from "@/i18n/locale-routing";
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

/**
 * Substituto de getI18n() para Server Components nos testes:
 * vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock())
 */
export function getTestServerI18n(options: I18nTestOptions = {}) {
  const translator = getTestTranslator(options);
  return {
    ...translator,
    localizePath: (path: string) => localizePath(translator.locale, path),
  };
}

/** Idioma usado pelo mock de "@/i18n/dictionaries"; os testes podem trocá-lo. */
export const serverI18nState: I18nTestOptions = {};

export function serverI18nMock() {
  return {
    getI18n: async () => getTestServerI18n(serverI18nState),
    getLocale: async () => serverI18nState.locale ?? "pt-BR",
    getDictionary: async () => getTestDictionary(serverI18nState.locale),
  };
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

/**
 * Resolve um Server Component assíncrono (ex.: <ExpenseList />, que chama getI18n) para que o
 * Testing Library consiga renderizá-lo; use com vi.mock("@/i18n/dictionaries", serverI18nMock).
 */
export async function resolveServer(element: ReactElement): Promise<ReactElement> {
  const component = element.type as (props: unknown) => Promise<ReactElement> | ReactElement;
  return component(element.props);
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
