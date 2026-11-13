import { screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/allocation/actions", () => ({
  saveAllocation: vi.fn(),
  savePresentSplit: vi.fn(),
}));
vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { AllocationSlider } from "@/features/allocation/components/allocation-slider";
import { PresentSplitSlider } from "@/features/allocation/components/present-split-slider";
import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { SpendingChart } from "@/features/control/components/spending-chart";
import { SpendingSummary } from "@/features/control/components/spending-summary";
import { PartBudget } from "@/features/expenses/components/part-budget";
import { OverBudgetAlert } from "@/features/planning/components/over-budget-alert";
import { PlanningTabs } from "@/features/planning/components/planning-tabs";
import type { I18nTestOptions } from "../../setup/i18n";
import { renderWithI18n } from "../../setup/i18n";

// Valores na moeda configurada, com os separadores do idioma (feature 008, US3, FR-019–FR-021)

const USD_PT: I18nTestOptions = { locale: "pt-BR", currency: "USD" };
const BRL_EN: I18nTestOptions = { locale: "en-US", currency: "BRL" };

function withAllocation(children: ReactNode) {
  return (
    <AllocationProvider
      initialEssentialPercentage={70}
      initialEducationPercentage={5}
      initialFreePercentage={5}
    >
      {children}
    </AllocationProvider>
  );
}

describe("valores na moeda configurada (US3)", () => {
  it("resumo do Controle: português com dólar americano e inglês com real", () => {
    const { unmount } = renderWithI18n(
      <SpendingSummary limitCents={700000} spentCents={850000} />,
      USD_PT,
    );
    expect(screen.getByText("-US$ 1.500,00")).toBeInTheDocument();
    expect(screen.getByText("Acima do limite em US$ 1.500,00")).toBeInTheDocument();
    expect(screen.getByText("US$ 7.000,00")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/R\$ /);
    unmount();

    renderWithI18n(<SpendingSummary limitCents={700000} spentCents={135000} />, BRL_EN);
    expect(screen.getByText("Available")).toBeInTheDocument();
    expect(screen.getByText("R$5,650.00")).toBeInTheDocument();
    expect(screen.getByText("R$1,350.00")).toBeInTheDocument();
  });

  it("lista de gastos realizados com data e valor no idioma e na moeda", () => {
    renderWithI18n(
      <ActualExpenseList
        showCategory
        categories={[{ id: "c1", name: "Alimentação" }]}
        actualExpenses={[
          {
            id: "a1",
            name: "Groceries",
            amountCents: 123456,
            categoryId: "c1",
            categoryName: "Alimentação",
            spentOn: "2026-11-09",
            part: "essentials",
          },
        ]}
      />,
      BRL_EN,
    );
    expect(screen.getByText("R$1,234.56")).toBeInTheDocument();
    expect(screen.getByText("11/09/2026")).toBeInTheDocument();
    expect(screen.getByText("Food")).toBeInTheDocument();
  });

  it("legenda do gráfico com o limite na moeda", () => {
    renderWithI18n(
      <SpendingChart
        series={[{ day: 1, essentials: 0, education: 0, free: 0 }]}
        parts={["education"]}
        limits={{ essentials: 600000, education: 50000, free: 50000 }}
        monthLabel="Novembro de 2026"
      />,
      USD_PT,
    );
    expect(screen.getByTestId("chart-legend-education")).toHaveTextContent("Limite US$ 500,00");
  });

  it("sliders, planejado por parte e alerta do Planejamento na moeda", () => {
    renderWithI18n(
      withAllocation(
        <>
          <AllocationSlider revenueCents={1000000} />
          <PresentSplitSlider revenueCents={1000000} />
          <PartBudget part="education" revenueCents={1000000} plannedCents={60000} />
          <OverBudgetAlert section="expenses" revenueCents={1000000} totalCents={800000} />
        </>,
      ),
      USD_PT,
    );
    expect(screen.getByTestId("slider-value-expenses")).toHaveTextContent("US$ 7.000,00");
    expect(screen.getByText("70% da Receita · US$ 7.000,00")).toBeInTheDocument();
    expect(screen.getByText("Planejado US$ 600,00 de US$ 500,00")).toBeInTheDocument();
    expect(
      screen.getByText("O Momento Presente excede o planejado em US$ 1.000,00."),
    ).toBeInTheDocument();
  });

  it("cards das abas do Planejamento em inglês com real", () => {
    renderWithI18n(
      withAllocation(
        <PlanningTabs
          initialTab="income"
          revenueCents={1000000}
          incomeCount={2}
          expensesTotalCents={275000}
          goalsTotalCents={0}
          income={null}
          present={null}
          future={null}
        />,
      ),
      BRL_EN,
    );
    const tabs = screen.getByRole("tablist", { name: "Planning parts" });
    expect(within(tabs).getByText("R$10,000.00")).toBeInTheDocument();
    expect(within(tabs).getByText("2 incomes added")).toBeInTheDocument();
    expect(within(tabs).getByText("70% of income · expenses R$2,750.00 (39%)")).toBeInTheDocument();
  });

  it("dólar americano e dólar canadense são distinguíveis (FR-021)", () => {
    const { unmount } = renderWithI18n(<SpendingSummary limitCents={100} spentCents={0} />, {
      locale: "en-US",
      currency: "USD",
    });
    expect(screen.getAllByText("$1.00").length).toBeGreaterThan(0);
    unmount();
    renderWithI18n(<SpendingSummary limitCents={100} spentCents={0} />, {
      locale: "en-US",
      currency: "CAD",
    });
    expect(screen.getAllByText("CA$1.00").length).toBeGreaterThan(0);
  });
});
