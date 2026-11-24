import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MonthOverview } from "@/features/control/components/month-overview";
import type { ActualExpenseItem } from "@/features/control/queries";
import { renderWithI18n } from "../../setup/i18n";

// Painel do mês compartilhado por Controle e Home (feature 009, R3)

const EXPENSES: ActualExpenseItem[] = [
  { id: "a1", name: "Mercado", amountCents: 100000, categoryId: "c1", categoryName: "Alimentação", spentOn: "2026-11-05", part: "essentials", source: "personal" },
  { id: "a2", name: "Livro", amountCents: 60000, categoryId: "c2", categoryName: "Educação", spentOn: "2026-11-06", part: "free", source: "personal" },
];

const BASE = {
  actualExpenses: EXPENSES,
  endDate: "2026-11-13",
  monthLabel: "Novembro de 2026",
  partPercentages: { essentials: 65, free: 5 },
  presentLimitCents: 700000,
  partLimitCents: { essentials: 650000, free: 50000 },
};

function summaryValue(label: string) {
  const term = screen.getAllByText(label, { selector: "dt" })[0];
  return term.parentElement?.querySelector("dd")?.textContent;
}

describe("MonthOverview", () => {
  it("mostra barra por parte, resumo e gráfico de todo o Momento Presente", () => {
    renderWithI18n(<MonthOverview {...BASE} activePart={null} onTogglePart={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Partes do Momento Presente" })).toBeInTheDocument();
    expect(summaryValue("Limite")).toBe("R$ 7.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 1.600,00");
    expect(screen.getByText("R$ 5.400,00")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^chart-legend-/)).toHaveLength(2);
  });

  it("com uma parte ativa, considera só ela e avisa o excesso com texto", () => {
    renderWithI18n(<MonthOverview {...BASE} activePart="free" onTogglePart={vi.fn()} />);
    expect(summaryValue("Limite")).toBe("R$ 500,00");
    expect(summaryValue("Gasto")).toBe("R$ 600,00");
    expect(screen.getByText("Acima do limite em R$ 100,00")).toBeInTheDocument();
    expect(screen.getAllByTestId(/^chart-legend-/)).toHaveLength(1);
  });

  it("avisa o pai ao tocar numa parte da legenda", async () => {
    const onTogglePart = vi.fn();
    renderWithI18n(<MonthOverview {...BASE} activePart={null} onTogglePart={onTogglePart} />);
    const group = screen.getByRole("group", { name: "Partes do Momento Presente" });
    await userEvent.click(within(group).getByRole("button", { name: /^Livre,/ }));
    expect(onTogglePart).toHaveBeenCalledWith("free");
  });

  it("o gasto do casal entra nas somas de gasto e disponível pelo valor integral (feature 015, FR-025)", () => {
    const withCouple: ActualExpenseItem[] = [
      ...EXPENSES,
      { id: "c1", name: "Jantar do casal", amountCents: 40000, categoryId: "c1", categoryName: "Alimentação", spentOn: "2026-11-07", part: "essentials", source: "couple" },
    ];
    renderWithI18n(<MonthOverview {...BASE} actualExpenses={withCouple} activePart={null} onTogglePart={vi.fn()} />);
    expect(summaryValue("Gasto")).toBe("R$ 2.000,00");
    // Disponível = limite 7.000 − gasto 2.000
    expect(screen.getByText("R$ 5.000,00")).toBeInTheDocument();
  });

  it("com `chart`, mostra o gráfico recebido no lugar do padrão (feature 017)", () => {
    renderWithI18n(
      <MonthOverview {...BASE} activePart={null} onTogglePart={vi.fn()} chart={<div data-testid="custom-chart" />} />,
    );
    expect(screen.getByTestId("custom-chart")).toBeInTheDocument();
    expect(screen.queryAllByTestId(/^chart-legend-/)).toHaveLength(0);
  });

  it("com showTotal e sem parte ativa, o gráfico tem a linha Tudo (feature 017)", () => {
    renderWithI18n(<MonthOverview {...BASE} activePart={null} onTogglePart={vi.fn()} showTotal />);
    expect(screen.getByTestId("chart-legend-total")).toHaveTextContent("Tudo");
  });
});
