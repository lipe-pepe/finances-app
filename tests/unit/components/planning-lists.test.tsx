import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/expenses/actions", () => ({
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
}));
vi.mock("@/features/goals/actions", () => ({
  createGoal: vi.fn(),
  updateGoal: vi.fn(),
  deleteGoal: vi.fn(),
}));
vi.mock("@/features/incomes/actions", () => ({
  createIncome: vi.fn(),
  updateIncome: vi.fn(),
  deleteIncome: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { GoalList } from "@/features/goals/components/goal-list";
import { IncomeList } from "@/features/incomes/components/income-list";
import type { ReactNode } from "react";
import { I18nTestWrapper, resolveServer, serverI18nState } from "../../setup/i18n";

const HOUSING = { id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" };

describe("listas do planejamento", () => {
  it("usa o ícone de meta sem categoria", async () => {
    const { container } = render(
      await resolveServer(<GoalList
        categories={[HOUSING]}
        goals={[{ id: "g1", name: "Presente", amountCents: 15000, categoryId: null, categoryName: null, listItemId: null, listItemTotalCents: null }]}
      />),
    );
    expect(container.querySelector(".bg-category-none-soft")).not.toBeNull();
  });

  it("o ícone da meta mostra o nome da categoria no tooltip (feature 022, FR-028)", async () => {
    render(
      await resolveServer(
        <GoalList
          categories={[HOUSING]}
          goals={[{ id: "g2", name: "Reforma", amountCents: 15000, categoryId: HOUSING.id, categoryName: "Moradia", listItemId: null, listItemTotalCents: null }]}
        />,
      ),
      { wrapper: I18nTestWrapper },
    );
    expect(screen.getByRole("button", { name: "Moradia" })).toHaveClass("cursor-default");
  });

  it("mostra a carteira da marca em cada ganho", async () => {
    const { container } = render(
      await resolveServer(<IncomeList incomes={[{ id: "i1", name: "Salário", amountCents: 500000 }]} />),
    );
    expect(container.querySelector(".bg-primary-soft")).not.toBeNull();
  });
});

describe("listas do planejamento em inglês e em outra moeda (feature 008)", () => {
  it("traduz a lista vazia e usa a moeda configurada", async () => {
    serverI18nState.locale = "en-US";
    serverI18nState.currency = "USD";
    try {
      const wrapper = ({ children }: { children: ReactNode }) => (
        <I18nTestWrapper locale="en-US" currency="USD">
          {children}
        </I18nTestWrapper>
      );
      const { rerender } = render(
        await resolveServer(
          <GoalList
            categories={[HOUSING]}
            goals={[{ id: "g3", name: "House", amountCents: 150000, categoryId: HOUSING.id, categoryName: "Moradia", listItemId: null, listItemTotalCents: null }]}
          />,
        ),
        { wrapper },
      );
      expect(screen.getByText("$1,500.00")).toBeInTheDocument();
      rerender(await resolveServer(<GoalList categories={[HOUSING]} goals={[]} />));
      expect(screen.getByText("No goals added.")).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
      serverI18nState.currency = undefined;
    }
  });

  describe('item bloqueado "Gastos do Casal" (feature 015, FR-019)', () => {
    it("em Metas, a linha aparece com a parte do casal", async () => {
      render(await resolveServer(<GoalList categories={[HOUSING]} goals={[]} coupleShareCents={210_000} />));
      const row = screen.getByTestId("couple-share-row");
      expect(row).toHaveTextContent("Gastos do Casal");
      expect(row).toHaveTextContent("R$ 2.100,00");
      expect(within(row).queryByRole("button")).not.toBeInTheDocument();
    });

    it("em Metas, não aparece sem a parte do casal", async () => {
      render(await resolveServer(<GoalList categories={[HOUSING]} goals={[]} />));
      expect(screen.queryByTestId("couple-share-row")).not.toBeInTheDocument();
    });
  });
});
