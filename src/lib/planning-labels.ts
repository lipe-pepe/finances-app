import type { LabelI18n } from "@/i18n/translator";
import { usedLabel } from "@/lib/control-labels";
import type { PlanningSection } from "@/lib/planning";
import type { PlanningTab } from "@/lib/planning-tab";

// Textos da interface do planejamento (FR-009 a FR-012). Os domínios internos continuam
// "expenses" e "goals"; os nomes exibidos vêm do dicionário (planning.*, feature 008).

/** Nome da seção: "Momento Presente" / "Momento Futuro". */
export function sectionName(i18n: LabelI18n, section: PlanningSection): string {
  return i18n.t(`planning.sections.${section}`);
}

/** Rótulo do total da seção. Ex.: "Total do Momento Presente". */
export function sectionTotalLabel(i18n: LabelI18n, section: PlanningSection): string {
  return i18n.t(`planning.sectionTotals.${section}`);
}

/** Nome da aba do Planejamento. */
export function tabName(i18n: LabelI18n, tab: PlanningTab): string {
  return i18n.t(`planning.tabs.${tab}`);
}

/** Ex.: "O Momento Presente excede o planejado em R$ 100,00". */
export function overBudgetMessage(
  i18n: LabelI18n,
  section: PlanningSection,
  excessCents: number,
): string {
  return i18n.t(`planning.overBudget.${section}`, { amount: i18n.formatMoney(excessCents) });
}

/** Ex.: "Nenhum ganho cadastrado", "1 ganho cadastrado", "2 ganhos cadastrados". */
export function incomeCountLabel(i18n: LabelI18n, count: number): string {
  if (count === 0) return i18n.t("planning.incomeCount.zero");
  return count === 1
    ? i18n.t("planning.incomeCount.one")
    : i18n.t("planning.incomeCount.other", { count });
}

/** Resumo do card de um momento. Ex.: "50% da receita · gastos R$ 2.750,00 (88%)". */
export function momentSummary(
  i18n: LabelI18n,
  section: PlanningSection,
  percentage: number,
  totalCents: number,
  usedPercentage: number | null,
): string {
  return i18n.t(`planning.momentSummary.${section}`, {
    percentage,
    amount: i18n.formatMoney(totalCents),
    used: usedLabel(usedPercentage),
  });
}
