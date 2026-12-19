import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace }),
}));

import { HomeView } from "@/features/home/components/home-view";
import type { HomeMonthData, HomeMonthStatus } from "@/features/home/queries";
import { renderWithI18n } from "../../setup/i18n";

// Home (feature 009): estados do mês, troca de mês e painel

const CATEGORIES = [{ id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Moradia" }];
const LIMITS = {
  revenueCents: 1000000,
  presentPercentage: 70,
  partPercentages: { essentials: 65, free: 5 },
  presentLimitCents: 700000,
  partLimitCents: { essentials: 650000, free: 50000 },
};

function monthData(month: string, status: HomeMonthStatus, spentCents = 100000): HomeMonthData {
  return {
    month,
    status,
    limits: { ...LIMITS, month, hasPlanning: status === "open" || status === "closed" },
    actualExpenses: [
      {
        id: `${month}-1`,
        name: "Mercado",
        amountCents: spentCents,
        categoryId: CATEGORIES[0].id,
        categoryName: "Moradia",
        spentOn: month.replace("-01", "-05"),
        part: "essentials",
        source: "personal",
      },
    ],
  };
}

function renderHome(data: HomeMonthData = monthData("2026-11-01", "open"), locale?: "en-US") {
  return renderWithI18n(
    <HomeView
      today="2026-11-13"
      currentMonth="2026-11-01"
      data={data}
      categories={CATEGORIES}
    />,
    { locale },
  );
}

beforeEach(() => {
  replace.mockReset();
});

describe("HomeView — mês atual (US1, US2)", () => {
  it("mostra o painel e o formulário, sem o select de mês (ele fica no topo, feature 014)", () => {
    renderHome();
    expect(screen.queryByRole("combobox", { name: "Mês" })).not.toBeInTheDocument();
    expect(screen.queryByText("FECHADO")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Partes do Momento Presente" })).toBeInTheDocument();
    expect(screen.getByText("R$ 6.000,00")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Registrar gasto" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Parte" })).toBeInTheDocument();
  });

  it("não tem lista de gastos nem filtro de categoria (FR-013)", () => {
    renderHome();
    expect(screen.queryByRole("region", { name: "Gastos do mês" })).not.toBeInTheDocument();
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Categoria" })?.closest("form")).toBeTruthy();
  });

  it("não renderiza as abas Casal e Individual (ficam no HomeShell)", () => {
    renderHome();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("o gráfico da Home não tem a linha Tudo (feature 017, US3)", () => {
    renderHome();
    expect(screen.getAllByTestId(/^chart-legend-/)).toHaveLength(2);
    expect(screen.queryByTestId("chart-legend-total")).not.toBeInTheDocument();
  });

  it("ativar uma parte filtra o painel", async () => {
    renderHome();
    const group = screen.getByRole("group", { name: "Partes do Momento Presente" });
    await userEvent.click(within(group).getByRole("button", { name: /^Livre,/ }));
    const limit = screen.getAllByText("Limite", { selector: "dt" })[0];
    expect(limit.parentElement?.querySelector("dd")).toHaveTextContent("R$ 500,00");
  });
});

// Desde a feature 025 o mês fechado mostra o Fechamento, sem o formulário nem o aviso antigo
describe("HomeView — mês fechado (US3, feature 025)", () => {
  it("mostra o Fechamento no lugar do painel e do formulário", () => {
    renderHome(monthData("2026-10-01", "closed", 200000));
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.getByText("Este mês está fechado. Os gastos não podem ser editados.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Parte" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Registrar gasto" })).not.toBeInTheDocument();
  });
});

describe("HomeView — mês sem planejamento (US4)", () => {
  it("mês atual sem planejamento: convite com o botão Planejar, sem painel nem formulário", () => {
    renderHome(monthData("2026-11-01", "unplanned"));
    expect(
      screen.getByRole("heading", { name: "Faça o planejamento de novembro" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planejar" })).toHaveAttribute(
      "href",
      "/pt-BR/planning?view=individual",
    );
    expect(screen.queryByRole("group", { name: "Partes do Momento Presente" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Registrar gasto" })).not.toBeInTheDocument();
  });

  it("em inglês", () => {
    renderHome(monthData("2026-11-01", "unplanned"), "en-US");
    expect(screen.getByRole("heading", { name: "Plan November" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("href", "/en-US/planning?view=individual");
  });

  it("mês fechado nunca planejado: aviso e botão Planejar <mês novo> (feature 025, FR-005)", () => {
    renderHome(monthData("2026-10-01", "closedUnplanned"));
    expect(screen.getByRole("status")).toHaveTextContent("Você não fez planejamento e controle em outubro de 2026");
    // A feature 025 oferece "Planejar <mês novo>" se o mês atual ainda não foi planejado
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toBeInTheDocument();
  });
});
