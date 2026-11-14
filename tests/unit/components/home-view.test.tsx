import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const loadHomeMonth = vi.fn();
vi.mock("@/features/home/actions", () => ({
  loadHomeMonth: (...args: unknown[]) => loadHomeMonth(...args),
}));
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
  partPercentages: { essentials: 60, education: 5, free: 5 },
  presentLimitCents: 700000,
  partLimitCents: { essentials: 600000, education: 50000, free: 50000 },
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
      },
    ],
  };
}

function renderHome(current: HomeMonthData = monthData("2026-11-01", "open"), locale?: "en-US") {
  return renderWithI18n(
    <HomeView
      today="2026-11-13"
      currentMonth="2026-11-01"
      months={["2026-11-01", "2026-10-01", "2026-09-01"]}
      current={current}
      categories={CATEGORIES}
    />,
    { locale },
  );
}

async function chooseMonth(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Mês" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

beforeEach(() => {
  loadHomeMonth.mockReset();
  replace.mockReset();
});

describe("HomeView — mês atual (US1, US2)", () => {
  it("abre no mês atual, sem FECHADO, com painel e formulário", () => {
    renderHome();
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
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

  it("não renderiza as abas Casal e Individual (ficam na página, feature 011)", () => {
    renderHome();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("ativar uma parte filtra o painel", async () => {
    renderHome();
    const group = screen.getByRole("group", { name: "Partes do Momento Presente" });
    await userEvent.click(within(group).getByRole("button", { name: /^Educação,/ }));
    const limit = screen.getAllByText("Limite", { selector: "dt" })[0];
    expect(limit.parentElement?.querySelector("dd")).toHaveTextContent("R$ 500,00");
  });
});

describe("HomeView — meses anteriores (US3)", () => {
  it("busca o mês fechado, mostra FECHADO, o painel e o aviso no lugar do formulário", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: monthData("2026-10-01", "closed", 200000) });
    renderHome();
    await chooseMonth("Outubro de 2026");
    expect(loadHomeMonth).toHaveBeenCalledWith("2026-10-01");
    expect(await screen.findByText("FECHADO")).toBeInTheDocument();
    expect(screen.getByText("R$ 5.000,00")).toBeInTheDocument();
    expect(
      screen.getByText("Este mês está fechado. Os gastos são registrados só no mês atual."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Parte" })).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("volta ao mês atual pelo botão, sem nova busca", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: monthData("2026-10-01", "closed") });
    renderHome();
    await chooseMonth("Outubro de 2026");
    await userEvent.click(await screen.findByRole("button", { name: "Ir para Novembro de 2026" }));
    expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026");
    expect(screen.queryByText("FECHADO")).not.toBeInTheDocument();
    expect(loadHomeMonth).toHaveBeenCalledTimes(1);
  });

  it("trocar de mês desativa a parte ativa", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: monthData("2026-10-01", "closed") });
    renderHome();
    const group = screen.getByRole("group", { name: "Partes do Momento Presente" });
    await userEvent.click(within(group).getByRole("button", { name: /^Educação,/ }));
    await chooseMonth("Outubro de 2026");
    await screen.findByText("FECHADO");
    for (const button of within(
      screen.getByRole("group", { name: "Partes do Momento Presente" }),
    ).getAllByRole("button")) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("falha ao buscar: avisa e mantém o mês anterior", async () => {
    loadHomeMonth.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderHome();
    await chooseMonth("Outubro de 2026");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir a operação. Tente novamente.",
    );
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Mês" })).toHaveTextContent("Novembro de 2026"),
    );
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
      "/pt-BR/planning",
    );
    expect(screen.queryByRole("group", { name: "Partes do Momento Presente" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Registrar gasto" })).not.toBeInTheDocument();
  });

  it("em inglês", () => {
    renderHome(monthData("2026-11-01", "unplanned"), "en-US");
    expect(screen.getByRole("heading", { name: "Plan November" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Plan" })).toHaveAttribute("href", "/en-US/planning");
  });

  it("mês fechado nunca planejado: FECHADO e o aviso, sem botão Planejar (FR-019a)", async () => {
    loadHomeMonth.mockResolvedValue({ ok: true, data: monthData("2026-10-01", "closedUnplanned") });
    renderHome();
    await chooseMonth("Outubro de 2026");
    expect(await screen.findByRole("status")).toHaveTextContent("Este mês não foi planejado.");
    expect(screen.getByText("FECHADO")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Planejar" })).not.toBeInTheDocument();
  });
});
