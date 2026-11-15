"use client";
// Client Component: lista de ganhos da pessoa no formulário da etapa (useFieldArray do React Hook
// Form) e formulário de adicionar; tudo muda só na tela até Salvar.

import { DEFAULT_USER_COLOR } from "@/lib/user-color";
import { useFieldArray, useWatch, type Control } from "react-hook-form";
import { CopyPreviousButton } from "@/features/couple-planning/components/copy-previous-button";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { PlannedItemList } from "@/features/couple-planning/components/planned-item-list";
import type { CouplePlanningPerson } from "@/features/couple-planning/queries";
import { UserAvatar } from "@/features/profile/components/user-avatar";
import { useI18n } from "@/i18n/i18n-provider";
import { sumCents } from "@/lib/planning";

export type IncomeStepValues = {
  people: { userId: string; incomes: { name: string; amountCents: number }[] }[];
};

type PersonIncomeBlockProps = {
  index: number;
  person: CouplePlanningPerson;
  control: Control<IncomeStepValues>;
  onEditingChange: (editing: boolean) => void;
  /** Renda da pessoa no mês anterior, para "Copiar dados anteriores" */
  previousIncomes: { name: string; amountCents: number }[];
  previousMonth: string;
};

/** Bloco de uma pessoa na Receita: avatar, nome, ganhos, formulário e "Receita total". */
export function PersonIncomeBlock({
  index,
  person,
  control,
  onEditingChange,
  previousIncomes,
  previousMonth,
}: PersonIncomeBlockProps) {
  const { t, formatMoney } = useI18n();
  const { fields, append, update, remove, replace } = useFieldArray({
    control,
    name: `people.${index}.incomes`,
  });
  const incomes = useWatch({ control, name: `people.${index}.incomes` });
  const totalCents = sumCents((incomes ?? []).map((income) => income.amountCents));

  return (
    <section
      aria-labelledby={`income-person-${person.userId}`}
      className="flex flex-col gap-4 rounded-xl border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <UserAvatar avatarUrl={person.avatarUrl} initials={person.initials} alt="" size="sm" color={DEFAULT_USER_COLOR} />
          <h3 id={`income-person-${person.userId}`} className="font-semibold">
            {person.firstName}
          </h3>
        </div>
        <CopyPreviousButton
          items={previousIncomes}
          previousMonth={previousMonth}
          onCopy={(items) => replace(items.map((item) => ({ ...item })))}
        />
      </div>
      <PlannedItemForm
        nameLabel={t("couplePlanning.income.itemName")}
        onAdd={(item) => append({ name: item.name, amountCents: item.amountCents })}
      />
      <PlannedItemList
        items={fields.map((field) => ({
          key: field.id,
          name: field.name,
          amountCents: field.amountCents,
        }))}
        emptyMessage={t("couplePlanning.income.empty")}
        onUpdate={(itemIndex, values) => update(itemIndex, values)}
        onRemove={(itemIndex) => remove(itemIndex)}
        onEditingChange={onEditingChange}
      />
      <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
        <span>{t("couplePlanning.income.total")}</span>
        <span className="tabular-nums">{formatMoney(totalCents)}</span>
      </div>
    </section>
  );
}
