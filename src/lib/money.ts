import type { Locale } from "@/i18n/locales";
import type { Currency } from "@/lib/currency";

// Utilitários monetários. Todos os cálculos da aplicação usam centavos inteiros (number) para
// evitar erros de ponto flutuante; o banco armazena DECIMAL(12,2).

/** Maior valor aceito: 999.999.999,99 (em qualquer moeda) em centavos. */
export const MAX_AMOUNT_CENTS = 99_999_999_999;

// pt-BR aceita "1.234,56", "1234,56", "1234.56", "1.234" (milhar) e "1234"
const COMMA_DECIMAL = /^(\d{1,3}(?:\.\d{3})+|\d+),(\d{1,2})$/;
const DOT_DECIMAL = /^(\d+)\.(\d{1,2})$/;
const DOT_THOUSANDS = /^\d{1,3}(?:\.\d{3})+$/;
const INTEGER = /^\d+$/;
// en-US aceita "1,234.56", "1234.56", "1,234" (milhar) e "1234"; vírgula decimal é inválida
const EN_GROUPED = /^(\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;
const EN_PLAIN = /^(\d+)(?:\.(\d{1,2}))?$/;
// Símbolo de qualquer moeda suportada no início do texto (ex.: "US$ 10", "€10")
const CURRENCY_PREFIX = /^(?:R\$|US\$|CA\$|\$|£|€)\s*/;

type AmountParts = { integerPart: string; fractionPart: string };

function splitPtBr(value: string): AmountParts | null {
  const commaMatch = COMMA_DECIMAL.exec(value);
  if (commaMatch) {
    return { integerPart: commaMatch[1].replaceAll(".", ""), fractionPart: commaMatch[2] };
  }
  const dotMatch = DOT_DECIMAL.exec(value);
  if (dotMatch) {
    return { integerPart: dotMatch[1], fractionPart: dotMatch[2] };
  }
  if (DOT_THOUSANDS.test(value)) {
    return { integerPart: value.replaceAll(".", ""), fractionPart: "" };
  }
  if (INTEGER.test(value)) {
    return { integerPart: value, fractionPart: "" };
  }
  return null;
}

function splitEnUs(value: string): AmountParts | null {
  const match = EN_GROUPED.exec(value) ?? EN_PLAIN.exec(value);
  if (!match) return null;
  return { integerPart: match[1].replaceAll(",", ""), fractionPart: match[2] ?? "" };
}

/**
 * Converte o valor digitado para centavos, conforme as convenções do idioma (research R6).
 * Retorna null quando o formato é inválido (negativos, mais de duas casas decimais, caracteres
 * não numéricos ou separadores do outro idioma).
 */
export function parseAmountToCents(input: string, locale: Locale): number | null {
  const value = input.trim().replace(CURRENCY_PREFIX, "");
  const parts = locale === "en-US" ? splitEnUs(value) : splitPtBr(value);
  if (!parts) return null;

  // Evita perda de precisão em números absurdamente grandes
  if (parts.integerPart.length > 13) {
    return null;
  }

  return Number(parts.integerPart) * 100 + Number(parts.fractionPart.padEnd(2, "0"));
}

/** Atalho legado em pt-BR; removido ao fim da feature 008 (T060). */
export function parseBrlToCents(input: string): number | null {
  return parseAmountToCents(input, "pt-BR");
}

/** Converte centavos para a string decimal usada pelo banco (ex.: 123456 → "1234.56"). */
export function centsToDecimalString(cents: number): string {
  const integerPart = Math.floor(cents / 100);
  const fractionPart = String(cents % 100).padStart(2, "0");
  return `${integerPart}.${fractionPart}`;
}

/** Converte um valor decimal vindo do banco (Prisma Decimal ou string) para centavos. */
export function decimalToCents(value: { toString(): string } | string): number {
  const [integerPart, fractionPart = ""] = value.toString().split(".");
  return Number(integerPart) * 100 + Number(fractionPart.padEnd(2, "0").slice(0, 2));
}

/**
 * Converte centavos para o texto exibido em um campo de formulário, com o separador decimal do
 * idioma (ex.: 125050 → "1250,50" em pt-BR e "1250.50" em en-US).
 */
export function centsToInputString(cents: number, locale: Locale = "pt-BR"): string {
  const decimal = centsToDecimalString(cents);
  return locale === "en-US" ? decimal : decimal.replace(".", ",");
}

// Um formatador por par idioma × moeda, criado sob demanda
const moneyFormatters = new Map<string, Intl.NumberFormat>();

function getMoneyFormatter(locale: Locale, currency: Currency): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    moneyFormatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Formata centavos com os separadores do idioma e o símbolo da moeda (research R5). Ex.:
 * 150000 → "R$1,500.00" (en-US, BRL) ou "US$ 1.500,00" (pt-BR, USD).
 */
export function formatMoney(cents: number, locale: Locale, currency: Currency): string {
  // Troca o espaço não separável do Intl por um espaço comum, para exibição e testes estáveis
  return getMoneyFormatter(locale, currency)
    .format(cents / 100)
    .replace(/\u00a0/g, " ");
}

/** Símbolo da moeda no idioma (ex.: "US$" em pt-BR e "$" em en-US), para rótulos de campos. */
export function currencySymbol(locale: Locale, currency: Currency): string {
  const part = getMoneyFormatter(locale, currency)
    .formatToParts(0)
    .find(({ type }) => type === "currency");
  return part?.value ?? currency;
}

/** Atalho legado em pt-BR/BRL; removido ao fim da feature 008 (T060). */
export function formatBrl(cents: number): string {
  return formatMoney(cents, "pt-BR", "BRL");
}
