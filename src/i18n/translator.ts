import type { Dictionary } from "@/i18n/dictionaries/pt-BR";
import { interpolate, type InterpolationValues } from "@/i18n/interpolate";
import type { Locale } from "@/i18n/locales";
import { formatDate, formatMonthLabel } from "@/lib/calendar";
import type { Currency } from "@/lib/currency";
import { currencySymbol, formatMoney } from "@/lib/money";

// Funções de texto e formatação ligadas a um idioma e a uma moeda, compartilhadas pelo
// servidor (getI18n) e pelo cliente (useI18n). Não contém nada exclusivo de um dos lados.

/** Caminhos pontilhados de todas as folhas do dicionário (ex.: "planning.title"). */
type Leaves<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = Leaves<Dictionary>;

export type Translator = {
  locale: Locale;
  currency: Currency;
  dict: Dictionary;
  /**
   * Texto da chave com os placeholders preenchidos. Aceita também chaves vindas de dados (ex.:
   * mensagens de validação do servidor); chave desconhecida volta como está.
   */
  t: (key: TranslationKey | (string & {}), values?: InterpolationValues) => string;
  formatMoney: (cents: number) => string;
  currencySymbol: () => string;
  formatDate: (date: string) => string;
  formatMonth: (date: string) => string;
  formatPercent: (value: number) => string;
};

/** O mínimo que as funções de rótulos (src/lib/*-labels.ts) precisam do tradutor. */
export type LabelI18n = Pick<Translator, "t" | "formatMoney">;

function lookup(dict: Dictionary, key: string): string | null {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null || !Object.hasOwn(node, part)) {
      return null;
    }
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : null;
}

/** Cria o tradutor para o idioma e a moeda da requisição. */
export function createTranslator(locale: Locale, dict: Dictionary, currency: Currency): Translator {
  const percentFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return {
    locale,
    currency,
    dict,
    t: (key, values) => interpolate(lookup(dict, key) ?? key, values),
    formatMoney: (cents) => formatMoney(cents, locale, currency),
    currencySymbol: () => currencySymbol(locale, currency),
    formatDate: (date) => formatDate(date, locale),
    formatMonth: (date) => formatMonthLabel(date, locale),
    formatPercent: (value) => `${percentFormatter.format(value)}%`,
  };
}
