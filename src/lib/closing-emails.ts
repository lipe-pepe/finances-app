import type { Locale } from "@/i18n/locales";
import { resolveLocale } from "@/i18n/locales";
import { getMonthRange } from "@/lib/calendar";
import { getPreviousPlanningMonth } from "@/lib/planning-month";
import { SETTINGS_SECTION_PATHS, UNSUBSCRIBE_API_PATH, UNSUBSCRIBE_PATH } from "@/lib/app-routes";

// Regras puras dos emails de fechamento do mês (feature 026, research R3 e R4).

/** Máximo de tentativas de entrega por pessoa, tipo e mês (FR-015). */
export const CLOSING_EMAIL_MAX_ATTEMPTS = 5;
/** Um envio `pending` parado há mais que isso é tratado como falha na execução seguinte (R5). */
export const CLOSING_EMAIL_PENDING_STALE_MINUTES = 30;

export type ClosingEmailKind = "last_day" | "first_day";
export type ClosingEmailView = "couple" | "individual";
export type ClosingEmailJob = {
  kind: ClosingEmailKind;
  /** Dia 1 do mês de referência: o que acaba (last_day) ou o que fechou (first_day) */
  month: string;
};

/**
 * Qual email sai hoje: no último dia real do mês, o lembrete do mês corrente (FR-011); no dia 1, a
 * prévia do mês anterior; nos outros dias, nenhum. `today` é "YYYY-MM-DD" no fuso do app.
 */
export function resolveClosingEmailJob(today: string): ClosingEmailJob | null {
  const { first, last } = getMonthRange(today);
  if (today === last) return { kind: "last_day", month: first };
  if (today === first) return { kind: "first_day", month: getPreviousPlanningMonth(first) };
  return null;
}

/**
 * Aba do email: o casal tem prioridade (Clarifications Q1 e Q4). `null` = a pessoa não recebe
 * (FR-007, FR-008).
 */
export function pickClosingEmailView(confirmed: {
  coupleConfirmed: boolean;
  personalConfirmed: boolean;
}): ClosingEmailView | null {
  if (confirmed.coupleConfirmed) return "couple";
  if (confirmed.personalConfirmed) return "individual";
  return null;
}

/** Idioma do email: o último usado no app, ou pt-BR quando ainda não há (FR-013). */
export function resolveEmailLocale(stored: string | null | undefined): Locale {
  return resolveLocale(stored);
}

export type ClosingEmailLinks = {
  /** "Ver fechamento": a Home no mês e na aba */
  closing: string;
  /** "Registrar ganhos": Planejamento, parte Receita */
  registerIncome: string;
  /** "Descadastrar" do rodapé: página pública */
  unsubscribePage: string;
  /** Descadastro de um clique (RFC 8058), no cabeçalho List-Unsubscribe */
  unsubscribeOneClick: string;
  /** "Configurações" do rodapé */
  settings: string;
};

/** Links absolutos do email (contracts/emails.md). `month` é "YYYY-MM-01". */
export function closingEmailLinks(input: {
  appUrl: string;
  locale: Locale;
  view: ClosingEmailView;
  month: string;
  token: string;
}): ClosingEmailLinks {
  const base = input.appUrl.replace(/\/+$/, "");
  const localized = `${base}/${input.locale}`;
  return {
    closing: `${localized}/?view=${input.view}&month=${input.month.slice(0, 7)}`,
    registerIncome: `${localized}/planning?view=${input.view}&tab=income`,
    unsubscribePage: `${localized}${UNSUBSCRIBE_PATH}/${input.token}`,
    unsubscribeOneClick: `${base}${UNSUBSCRIBE_API_PATH}/${input.token}`,
    settings: `${localized}${SETTINGS_SECTION_PATHS.profile}`,
  };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Token do link de descadastro: um UUID. Qualquer outra coisa é tratada como inexistente (FR-019). */
export function isUnsubscribeToken(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}
