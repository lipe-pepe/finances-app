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

import { ExpenseList } from "@/features/expenses/components/expense-list";
import { GoalList } from "@/features/goals/components/goal-list";
import { IncomeList } from "@/features/incomes/components/income-list";
import type { ReactNode } from "react";
import { I18nTestWrapper, resolveServer, serverI18nState } from "../../setup/i18n";

const HOUSING = { id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" };

describe("listas do planejamento", () => {
  it("mostra o ícone da categoria em cada gasto", async () => {
    const { container } = render(
      await resolveServer(<ExpenseList
        categories={[HOUSING]}
        expenses={[
          {
            id: "e1",
            name: "Aluguel",
            amountCents: 120000,
            categoryId: HOUSING.id,
            categoryName: "Moradia",
            part: "essentials",
          },
        ]}
      />),
    );
    expect(container.querySelector(".bg-category-housing-soft")).not.toBeNull();
  });

  it("mostra a parte de cada gasto (feature 006, FR-012)", async () => {
    render(
      await resolveServer(<ExpenseList
        categories={[HOUSING]}
        expenses={[
          {
            id: "e2",
            name: "Curso",
            amountCents: 40000,
            categoryId: HOUSING.id,
            categoryName: "Moradia",
            part: "free",
          },
        ]}
      />),
    );
    expect(screen.getByText("Livre")).toBeInTheDocument();
  });

  it("usa a mensagem de vazio recebida, ou a padrão (feature 007, FR-015)", async () => {
    const { rerender } = render(
      await resolveServer(<ExpenseList categories={[HOUSING]} expenses={[]} emptyMessage="Nenhum gasto em Livre." />),
    );
    expect(screen.getByText("Nenhum gasto em Livre.")).toBeInTheDocument();
    rerender(await resolveServer(<ExpenseList categories={[HOUSING]} expenses={[]} />));
    expect(screen.getByText("Nenhum gasto cadastrado.")).toBeInTheDocument();
  });

  it("usa o ícone de meta sem categoria", async () => {
    const { container } = render(
      await resolveServer(<GoalList
        categories={[HOUSING]}
        goals={[{ id: "g1", name: "Presente", amountCents: 15000, categoryId: null, categoryName: null }]}
      />),
    );
    expect(container.querySelector(".bg-category-none-soft")).not.toBeNull();
  });

  it("mostra a carteira da marca em cada ganho", async () => {
    const { container } = render(
      await resolveServer(<IncomeList incomes={[{ id: "i1", name: "Salário", amountCents: 500000 }]} />),
    );
    expect(container.querySelector(".bg-brand-soft")).not.toBeNull();
  });
});

describe("listas do planejamento em inglês e em outra moeda (feature 008)", () => {
  it("traduz categoria, parte e lista vazia e usa a moeda configurada", async () => {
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
          <ExpenseList
            categories={[HOUSING]}
            expenses={[
              {
                id: "e3",
                name: "Rent",
                amountCents: 150000,
                categoryId: HOUSING.id,
                categoryName: "Moradia",
                part: "essentials",
              },
            ]}
          />,
        ),
        { wrapper },
      );
      expect(screen.getByText("Housing")).toBeInTheDocument();
      expect(screen.getByText("Essentials")).toBeInTheDocument();
      expect(screen.getByText("$1,500.00")).toBeInTheDocument();
      rerender(await resolveServer(<GoalList categories={[HOUSING]} goals={[]} />));
      expect(screen.getByText("No goals added.")).toBeInTheDocument();
    } finally {
      serverI18nState.locale = undefined;
      serverI18nState.currency = undefined;
    }
  });

  describe('item bloqueado "Gastos do Casal" (feature 015, FR-019)', () => {
    it("a linha mostra o nome, o valor, o cadeado e o texto, sem editar nem apagar", async () => {
      render(await resolveServer(<ExpenseList categories={[HOUSING]} expenses={[]} coupleShareCents={408_000} />));
      const row = screen.getByTestId("couple-share-row");
      expect(row).toHaveTextContent("Gastos do Casal");
      expect(row).toHaveTextContent("R$ 4.080,00");
      expect(row).toHaveTextContent("Vem do planejamento do casal");
      expect(row.querySelector("svg.lucide-lock")).not.toBeNull();
      expect(within(row).queryByRole("button")).not.toBeInTheDocument();
      expect(screen.queryByText(/Nenhum gasto/)).not.toBeInTheDocument();
    });

    it("aparece junto dos gastos próprios, antes deles", async () => {
      render(
        await resolveServer(
          <ExpenseList
            categories={[HOUSING]}
            coupleShareCents={31_200}
            expenses={[
              { id: "e1", name: "Aluguel", amountCents: 120_000, categoryId: HOUSING.id, categoryName: "Moradia", part: "essentials" },
            ]}
          />,
        ),
      );
      const items = screen.getAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent("Gastos do Casal");
      expect(items[1]).toHaveTextContent("Aluguel");
    });

    it("não aparece com valor zero ou sem casal", async () => {
      render(await resolveServer(<ExpenseList categories={[HOUSING]} expenses={[]} coupleShareCents={0} />));
      expect(screen.queryByTestId("couple-share-row")).not.toBeInTheDocument();
      expect(screen.getByText("Nenhum gasto cadastrado.")).toBeInTheDocument();
    });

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
