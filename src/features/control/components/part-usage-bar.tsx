"use client";
// Client Component: usa a barra de uso genérica, que depende de estado e eventos no navegador.

import { SeriesUsageBar, type UsageSeries } from "@/features/control/components/series-usage-bar";
import { PART_DOT_CLASSES } from "@/features/planning/components/part-colors";
import { useI18n } from "@/i18n/i18n-provider";
import { partName, partPercentLabel, partToggleLabel, type PercentBase } from "@/lib/part-labels";
import {
  PRESENT_PARTS,
  type PartCents,
  type PartPercentages,
  type PresentPart,
} from "@/lib/present-parts";

type PartUsageBarProps = {
  /** Gasto de cada parte na seleção de categoria */
  spentByPart: PartCents;
  /** Limite de todo o Momento Presente */
  limitCents: number;
  percentages: PartPercentages;
  /** Base dos textos de porcentagem: Receita (padrão) ou limite do casal (feature 016) */
  percentBase?: PercentBase;
  activePart: PresentPart | null;
  onToggle: (part: PresentPart) => void;
};

/**
 * Barra de uso do Momento Presente com um trecho por parte (feature 006, FR-024–FR-030): a parte
 * é só a configuração das séries da barra genérica (feature 014).
 */
export function PartUsageBar({
  spentByPart,
  limitCents,
  percentages,
  percentBase = "revenue",
  activePart,
  onToggle,
}: PartUsageBarProps) {
  const i18n = useI18n();
  const series: UsageSeries[] = PRESENT_PARTS.map((part) => ({
    key: part,
    label: partName(i18n, part),
    dotClass: PART_DOT_CLASSES[part],
    percent: percentages[part],
    spentCents: spentByPart[part],
    toggleLabel: partToggleLabel(i18n, part, percentages[part], spentByPart[part], percentBase),
    tooltip: partPercentLabel(i18n, part, percentages[part], percentBase),
  }));

  return (
    <SeriesUsageBar
      series={series}
      totalLimitCents={limitCents}
      active={activePart}
      onToggle={(key) => onToggle(key as PresentPart)}
      groupLabel={i18n.t("parts.usageBarLabel")}
    />
  );
}
