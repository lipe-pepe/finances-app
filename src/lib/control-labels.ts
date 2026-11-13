import type { LabelI18n } from "@/i18n/translator";
import type { Locale } from "@/i18n/locales";
import { formatMonthLabel } from "@/lib/calendar";
import { lowerFirstInSentence } from "@/lib/planning-month";

// Frases da página Controle montadas com valores; os textos ficam no dicionário (control.*).

/** Percentual usado; "—" quando indefinido (planejado zero com gasto). */
export function usedLabel(usedPercentage: number | null): string {
  return usedPercentage === null ? "—" : `${usedPercentage}%`;
}

/**
 * Dica do campo de data. Ex.: "Somente dias de novembro de 2026." / "Only days in November 2026."
 * Em português o mês fica em minúscula no meio da frase.
 */
export function dateHint(i18n: LabelI18n & { locale: Locale }, today: string): string {
  const month = lowerFirstInSentence(formatMonthLabel(today, i18n.locale), i18n.locale);
  return i18n.t("control.dateHint", { month });
}

/** Mensagem do disponível negativo; recebe o excesso (positivo) em centavos. */
export function overLimitMessage(i18n: LabelI18n, excessCents: number): string {
  return i18n.t("control.overLimit", { amount: i18n.formatMoney(excessCents) });
}
