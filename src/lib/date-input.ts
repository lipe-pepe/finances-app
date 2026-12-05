import type { Locale } from "@/i18n/locales";
import { isValidCalendarDate } from "@/lib/calendar";

// Data digitada no formato do idioma do app (feature 022, US5, research R2): pt-BR DD/MM/AAAA e
// en-US MM/DD/YYYY. O campo nativo de data usa o formato do navegador; por isso o texto é nosso, e
// o servidor continua recebendo a data ISO (YYYY-MM-DD).

/** Ordem de dia e mês por idioma. */
const DAY_FIRST: Record<Locale, boolean> = { "pt-BR": true, "en-US": false };

/** Padrão mostrado no placeholder. */
export function dateInputPattern(locale: Locale): string {
  return DAY_FIRST[locale] ? "DD/MM/AAAA" : "MM/DD/YYYY";
}

/** Data ISO (YYYY-MM-DD) no formato do idioma; texto vazio se a data não for válida. */
export function formatDateInput(iso: string, locale: Locale): string {
  if (!isValidCalendarDate(iso)) return "";
  const [year, month, day] = iso.split("-");
  return DAY_FIRST[locale] ? `${day}/${month}/${year}` : `${month}/${day}/${year}`;
}

/** Texto no formato do idioma → data ISO; `null` se incompleto ou se o dia não existir. */
export function parseDateInput(text: string, locale: Locale): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [, first, second, year] = match;
  const [day, month] = DAY_FIRST[locale] ? [first, second] : [second, first];
  const iso = `${year}-${month}-${day}`;
  return isValidCalendarDate(iso) ? iso : null;
}

/** Máscara da digitação: só dígitos (até 8), com as barras depois do 2º e do 4º. */
export function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
