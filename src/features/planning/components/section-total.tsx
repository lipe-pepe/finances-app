import { getI18n } from "@/i18n/dictionaries";

type SectionTotalProps = {
  label: string;
  totalCents: number;
};

/** Exibe o total de uma seção (receita, gastos ou metas) na moeda do usuário. */
export async function SectionTotal({ label, totalCents }: SectionTotalProps) {
  const { formatMoney } = await getI18n();
  return (
    <div className="flex items-baseline justify-between gap-4 pt-1 font-semibold">
      <span>{label}</span>
      <span className="tabular-nums">{formatMoney(totalCents)}</span>
    </div>
  );
}
