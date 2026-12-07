"use client";
// Client Component: liga o seletor da Lista de Metas ao formulário de nova meta.

import { useState, type ReactNode } from "react";
import { GoalForm } from "@/features/goals/components/goal-form";
import { toGoalPrefill, type GoalPrefill } from "@/features/lists/components/goal-link-chip";
import { ListPicker } from "@/features/lists/components/list-picker";
import type { ListItem } from "@/features/lists/queries";
import type { CategoryOption } from "@/features/planning/queries";

type GoalComposerProps = {
  /** Título do grupo, renderizado no servidor; o seletor fica à direita dele */
  title: ReactNode;
  categories: CategoryOption[];
  scope: "individual";
  items: ListItem[];
};

/** Nova meta do planejamento individual: escolher na lista só preenche o formulário (feature 023). */
export function GoalComposer({ title, categories, scope, items }: GoalComposerProps) {
  const [prefill, setPrefill] = useState<GoalPrefill | undefined>(undefined);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {title}
        <ListPicker
          kind="goal"
          scope={scope}
          items={items}
          onPick={(item) => setPrefill((previous) => toGoalPrefill(item, previous))}
        />
      </div>
      <div className="rounded-2xl border bg-card p-4">
        <GoalForm mode="create" categories={categories} prefill={prefill} />
      </div>
    </div>
  );
}
