import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/incomes/actions", () => ({ createIncome: vi.fn(), updateIncome: vi.fn() }));
vi.mock("@/features/expenses/actions", () => ({ createExpense: vi.fn(), updateExpense: vi.fn() }));
vi.mock("@/features/goals/actions", () => ({ createGoal: vi.fn(), updateGoal: vi.fn() }));
vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { ActualExpenseForm } from "@/features/control/components/actual-expense-form";
import { PlannedItemForm } from "@/features/couple-planning/components/planned-item-form";
import { GoalForm } from "@/features/goals/components/goal-form";
import { IncomeForm } from "@/features/incomes/components/income-form";
import { renderWithI18n } from "../../setup/i18n";

// Campo de valor de todos os formulários na moeda e no idioma (feature 008, US3, FR-019)

const CATEGORIES = [{ id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" }];

const FORMS: [string, ReactElement][] = [
  ["ganho", <IncomeForm key="income" mode="create" />],
  // Gasto planejado: o mesmo formulário nas páginas individual e do casal (feature 022, FR-014)
  [
    "gasto planejado",
    <PlannedItemForm key="expense" nameLabel="Nome" categoryMode="required" categories={CATEGORIES} onAdd={vi.fn()} />,
  ],
  ["meta", <GoalForm key="goal" mode="create" categories={CATEGORIES} />],
  ["gasto realizado", <ActualExpenseForm key="actual" mode="create" categories={CATEGORIES} />],
];

describe.each(FORMS)("formulário de %s", (_, form) => {
  it("mostra o símbolo da moeda e o exemplo no formato do idioma", () => {
    const { unmount } = renderWithI18n(form, { locale: "pt-BR", currency: "USD" });
    expect(screen.getByLabelText("Valor (US$)")).toHaveAttribute("placeholder", "0,00");
    unmount();
    renderWithI18n(form, { locale: "en-US", currency: "BRL" });
    expect(screen.getByLabelText("Amount (R$)")).toHaveAttribute("placeholder", "0.00");
  });

  it("mostra o valor máximo na moeda configurada", async () => {
    const user = userEvent.setup();
    renderWithI18n(form, { locale: "pt-BR", currency: "USD" });
    await user.type(screen.getByLabelText("Valor (US$)"), "1.000.000.000,00");
    await user.click(screen.getByRole("button", { name: /^Adicionar/ }));
    expect(await screen.findByText("O valor máximo é US$ 999.999.999,99.")).toBeInTheDocument();
  });

  it("em inglês, mostra o valor máximo no formato americano", async () => {
    const user = userEvent.setup();
    renderWithI18n(form, { locale: "en-US", currency: "EUR" });
    await user.type(screen.getByLabelText("Amount (€)"), "1,000,000,000.00");
    await user.click(screen.getByRole("button", { name: /^Add/ }));
    expect(await screen.findByText("The maximum amount is €999,999,999.99.")).toBeInTheDocument();
  });
});
