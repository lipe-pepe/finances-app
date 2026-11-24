import type { LabelI18n } from "@/i18n/translator";
import type { PresentPart } from "@/lib/present-parts";

// Textos das partes do Momento Presente (specs/006-present-moment-parts/contracts/ui.md). Os
// textos ficam no dicionário (parts.*); estas funções só montam as frases com os valores.

/** Base da porcentagem das partes: Receita (individual) ou limite do Momento Presente (casal). */
export type PercentBase = "revenue" | "limit";

/** Nome da parte no idioma atual (ex.: "Gastos Essenciais" / "Essentials"). */
export function partName(i18n: LabelI18n, part: PresentPart): string {
  return i18n.t(`parts.names.${part}`);
}

/** Tooltip da barra de uso. Ex.: "Livre · 5% da Receita". */
export function partPercentLabel(
  i18n: LabelI18n,
  part: PresentPart,
  percentage: number,
  base: PercentBase = "revenue",
): string {
  const key = base === "limit" ? "parts.percentOfLimit" : "parts.percentOfRevenue";
  return i18n.t(key, { part: partName(i18n, part), percentage });
}

/** Total do Momento Presente na aba. Ex.: "70% da Receita · R$ 7.000,00". */
export function presentTotalLabel(i18n: LabelI18n, percentage: number, cents: number): string {
  return i18n.t("parts.presentTotal", { percentage, amount: i18n.formatMoney(cents) });
}

/** Nome acessível de uma divisão do slider. */
export function thumbLabel(i18n: LabelI18n, left: PresentPart, right: PresentPart): string {
  return i18n.t("parts.thumb", { left: partName(i18n, left), right: partName(i18n, right) });
}

/** Valor anunciado de uma divisão do slider. Ex.: "Gastos Essenciais 65%, Livre 5%". */
export function partSplitValueText(
  i18n: LabelI18n,
  values: Partial<Record<PresentPart, number>>,
): string {
  return Object.entries(values)
    .map(([part, percentage]) =>
      i18n.t("parts.splitValue", { part: partName(i18n, part as PresentPart), percentage }),
    )
    .join(", ");
}

/** Planejado da parte em relação ao seu valor. */
export function partPlannedLabel(i18n: LabelI18n, plannedCents: number, limitCents: number): string {
  return i18n.t("parts.planned", {
    planned: i18n.formatMoney(plannedCents),
    limit: i18n.formatMoney(limitCents),
  });
}

/** Alerta de parte excedida (FR-014). */
export function partExcessMessage(i18n: LabelI18n, part: PresentPart, excessCents: number): string {
  return i18n.t("parts.excess", {
    part: partName(i18n, part),
    amount: i18n.formatMoney(excessCents),
  });
}

/**
 * Frase do resumo textual do gráfico para uma série qualquer: uma parte, uma pessoa ou Juntos
 * (FR-020; generalizada na feature 014).
 */
export function seriesChartSummary(
  i18n: LabelI18n,
  input: { label: string; spentCents: number; limitCents: number },
): string {
  const base = i18n.t("parts.chartSummary", {
    part: input.label,
    spent: i18n.formatMoney(input.spentCents),
    limit: i18n.formatMoney(input.limitCents),
  });
  return input.spentCents > input.limitCents ? `${base} ${i18n.t("parts.aboveLimit")}` : base;
}

/** Frase do resumo textual do gráfico para uma parte (FR-020). */
export function partChartSummary(
  i18n: LabelI18n,
  input: { part: PresentPart; spentCents: number; limitCents: number },
): string {
  return seriesChartSummary(i18n, {
    label: partName(i18n, input.part),
    spentCents: input.spentCents,
    limitCents: input.limitCents,
  });
}

/** Nome acessível do botão da legenda da barra de uso. */
export function partToggleLabel(
  i18n: LabelI18n,
  part: PresentPart,
  percentage: number,
  spentCents: number,
  base: PercentBase = "revenue",
): string {
  return i18n.t(base === "limit" ? "parts.toggleOfLimit" : "parts.toggle", {
    part: partName(i18n, part),
    percentage,
    spent: i18n.formatMoney(spentCents),
  });
}

// Aba Momento Presente uma parte por vez (feature 007)

/** Opção do seletor de parte; indica em texto a parte excedida (FR-013). */
export function partOptionLabel(i18n: LabelI18n, part: PresentPart, exceeded: boolean): string {
  const name = partName(i18n, part);
  return exceeded ? i18n.t("parts.optionExceeded", { part: name }) : name;
}

/** Lista vazia da parte selecionada (FR-015). */
export function partEmptyMessage(i18n: LabelI18n, part: PresentPart): string {
  return i18n.t("parts.empty", { part: partName(i18n, part) });
}

/** Rótulo do total da parte selecionada. */
export function partTotalLabel(i18n: LabelI18n, part: PresentPart): string {
  return i18n.t("parts.total", { part: partName(i18n, part) });
}
