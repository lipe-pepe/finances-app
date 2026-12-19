import type { Locale } from "@/i18n/locales";
import { formatMonthLabel, getToday, toDbDate } from "@/lib/calendar";

// Mês do planejamento (feature 010): sempre o dia 1 do mês, como "YYYY-MM-01". O mês atual usa o
// fuso da aplicação, o mesmo "hoje" do Controle; meses anteriores estão fechados.

/** Ex.: "2026-11-13" → "2026-11-01". */
export function toPlanningMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

/** Mês que pode ser planejado agora (fuso America/Sao_Paulo). */
export function getCurrentPlanningMonth(now: Date): string {
  return toPlanningMonth(getToday(now));
}

/** Mês imediatamente anterior a `month`. Ex.: "2026-01-01" → "2025-12-01". */
export function getPreviousPlanningMonth(month: string): string {
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  return monthNumber === 1
    ? `${year - 1}-12-01`
    : `${year}-${String(monthNumber - 1).padStart(2, "0")}-01`;
}

/** Mês anterior ao atual: o planejamento dele não pode mais mudar (FR-009). */
export function isClosedMonth(month: string, currentMonth: string): boolean {
  // Strings ISO "YYYY-MM-01" comparam na ordem cronológica
  return month < currentMonth;
}

/** Ex.: "Novembro de 2026" / "November 2026". */
export function formatPlanningMonth(month: string, locale: Locale): string {
  return formatMonthLabel(month, locale);
}

// Formatadores do nome do mês sozinho, por idioma
const monthNameFormatters = new Map<Locale, Intl.DateTimeFormat>();

/**
 * Nome do mês para o meio de uma frase: "dezembro" (pt-BR, minúscula) / "December" (en-US).
 * Usado em "Faça o planejamento de dezembro".
 */
export function monthInSentence(month: string, locale: Locale): string {
  let formatter = monthNameFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
    monthNameFormatters.set(locale, formatter);
  }
  return lowerFirstInSentence(formatter.format(toDbDate(month)), locale);
}

/** Em português, nomes de mês ficam em minúscula no meio da frase; em inglês, não. */
export function lowerFirstInSentence(text: string, locale: Locale): string {
  if (locale !== "pt-BR") return text;
  return `${text.charAt(0).toLocaleLowerCase("pt-BR")}${text.slice(1)}`;
}

/** Mês atual como o Date que o Prisma grava numa coluna DATE (filtro das Server Actions). */
export function currentPlanningMonthDate(now: Date = new Date()): Date {
  return toDbDate(getCurrentPlanningMonth(now));
}

/**
 * Meses de `first` até `last` (inclusive), do mais recente ao mais antigo. Ex.: ("2026-09-01",
 * "2026-11-01") → ["2026-11-01", "2026-10-01", "2026-09-01"]. Usado pelo select de mês da Home.
 */
export function listMonthsDescending(first: string, last: string): string[] {
  const months: string[] = [];
  let year = Number(last.slice(0, 4));
  let month = Number(last.slice(5, 7));
  for (let current = last; current >= first; ) {
    months.push(current);
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
    current = `${year}-${String(month).padStart(2, "0")}-01`;
  }
  return months;
}

/**
 * Mês do cadastro: o instante em que a conta foi criada (`created_at` do Supabase Auth), no fuso da
 * aplicação, reduzido ao mês. Ex.: 01/12 à 01h UTC é 30/11 em São Paulo → "2026-11-01" (feature 025).
 */
export function toSignupMonth(createdAt: string | Date): string {
  return toPlanningMonth(getToday(typeof createdAt === "string" ? new Date(createdAt) : createdAt));
}

/**
 * Meses do select da Home (FR-001): do mês do cadastro até o mês atual, do mais recente ao mais
 * antigo. Um cadastro depois do mês atual (relógio atrasado) cai no mês atual.
 */
export function listMonthsSince(signupMonth: string, currentMonth: string): string[] {
  return listMonthsDescending(signupMonth > currentMonth ? currentMonth : signupMonth, currentMonth);
}
