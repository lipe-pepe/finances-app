import { render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("@/features/couple-home/actions", () => ({
  createCoupleActualExpense: vi.fn(),
  updateCoupleActualExpense: vi.fn(),
  deleteCoupleActualExpense: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

// O jsdom não mede layout, então o Recharts não desenha os traços; os componentes de série
// viram marcadores simples para conferir o que é desenhado
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: (props: { dataKey?: string }) => <div data-testid="area" data-key={props.dataKey} />,
    Line: (props: { dataKey?: string }) => <div data-testid="line" data-key={props.dataKey} />,
    ReferenceLine: (props: { y?: number }) => <div data-testid="limit" data-y={props.y} />,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import type { CoupleControlExpense, CoupleControlPerson } from "@/lib/couple-control";

// Painel do Controle do casal (feature 016, FR-009, FR-010, FR-010a)

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const FOOD = "1c7f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const HOUSING = "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const CATEGORIES = [
  { id: FOOD, name: "Alimentação" },
  { id: HOUSING, name: "Moradia" },
];
const PEOPLE: CoupleControlPerson[] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];
// Limites do casal: essenciais 6.000 e livres 4.000 (soma 10.000)
const PART_LIMITS = { essentials: 600000, free: 400000 };
const PERCENTAGES = { essentials: 60, free: 40 };

const EXPENSES: CoupleControlExpense[] = [
  { id: "a1", name: "Mercado", amountCents: 120000, categoryId: FOOD, categoryName: "Alimentação", spentOn: "2026-11-08", part: "essentials", source: "couple", paidByUserId: ANA },
  { id: "a2", name: "Aluguel", amountCents: 300000, categoryId: HOUSING, categoryName: "Moradia", spentOn: "2026-11-02", part: "essentials", source: "couple", paidByUserId: BRUNO },
  { id: "a3", name: "Cinema", amountCents: 5000, categoryId: FOOD, categoryName: "Alimentação", spentOn: "2026-11-03", part: "free", source: "couple", paidByUserId: BRUNO },
];

function summaryValue(label: string) {
  return screen.getByText(label, { selector: "dt" }).nextSibling?.textContent;
}

function renderDashboard(expenses = EXPENSES, initialView: "people" | "type" = "people") {
  return render(
    <CoupleControlDashboard
      today="2026-11-09"
      categories={CATEGORIES}
      people={PEOPLE}
      expenses={expenses}
      partPercentages={PERCENTAGES}
      presentLimitCents={1000000}
      partLimitCents={PART_LIMITS}
      initialView={initialView}
    />,
  );
}

function payer(name: string) {
  return within(screen.getByRole("group", { name: "Quem pagou" })).getByRole("button", { name });
}

describe("CoupleControlDashboard", () => {
  it("começa em Todos, com os gastos dos dois e o limite do casal", () => {
    renderDashboard();
    expect(payer("Todos")).toHaveAttribute("aria-pressed", "true");
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 4.250,00");
    const list = screen.getByRole("region", { name: "Gastos do mês" });
    expect(within(list).getByText("Mercado")).toBeInTheDocument();
    expect(within(list).getByText("Aluguel")).toBeInTheDocument();
    expect(within(list).getByText("Pago por Ana")).toBeInTheDocument();
    expect(within(list).getAllByText("Pago por Bruno")).toHaveLength(2);
  });

  it("a barra de partes mostra a porcentagem do limite, não da Receita", () => {
    renderDashboard();
    expect(screen.getByRole("button", { name: /^Livre, 40% do limite,/ })).toBeInTheDocument();
  });

  it("escolher uma pessoa filtra lista, resumo e gráfico, mas não os limites", async () => {
    renderDashboard();
    await userEvent.click(payer("Bruno"));
    expect(payer("Bruno")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
    expect(screen.getByText("Aluguel")).toBeInTheDocument();
    expect(summaryValue("Gasto")).toBe("R$ 3.050,00");
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
    expect(summaryValue("Disponível")).toBe("R$ 6.950,00");
  });

  it("o filtro de quem pagou se soma à categoria e à parte ativa", async () => {
    renderDashboard();
    await userEvent.click(payer("Bruno"));
    await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
    await userEvent.click(await screen.findByRole("option", { name: "Alimentação" }));
    expect(screen.getByText("Cinema")).toBeInTheDocument();
    expect(screen.queryByText("Aluguel")).not.toBeInTheDocument();
    expect(summaryValue("Gasto")).toBe("R$ 50,00");

    await userEvent.click(screen.getByRole("button", { name: /^Gastos Essenciais,/ }));
    expect(screen.queryByText("Cinema")).not.toBeInTheDocument();
    expect(summaryValue("Limite")).toBe("R$ 6.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 0,00");
  });

  it("pessoa sem gastos: uso zerado e estado vazio", () => {
    renderDashboard(EXPENSES.filter((item) => item.paidByUserId === ANA));
    return userEvent.click(payer("Bruno")).then(() => {
      expect(screen.getByText("Nenhum gasto registrado")).toBeInTheDocument();
      expect(summaryValue("Gasto")).toBe("R$ 0,00");
      expect(summaryValue("Disponível")).toBe("R$ 10.000,00");
    });
  });

  it("na troca de idioma, quem pagou continua escolhido; id inválido volta a Todos", async () => {
    sessionStorage.setItem("locale-switch-carry", JSON.stringify({ "coupleControl.payer": BRUNO }));
    renderDashboard();
    await waitFor(() => expect(payer("Bruno")).toHaveAttribute("aria-pressed", "true"));

    sessionStorage.setItem("locale-switch-carry", JSON.stringify({ "coupleControl.payer": "invalido" }));
    renderDashboard();
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Todos", pressed: true }).length).toBeGreaterThan(0));
  });

  describe("visão do gráfico (feature 017, FR-006 a FR-010)", () => {
    const legends = () => screen.getAllByTestId(/^chart-legend-/).map((item) => item.dataset.testid);

    it("abre em Quem gastou: as duas pessoas e Juntos", () => {
      renderDashboard();
      expect(legends()).toEqual([`chart-legend-${ANA}`, `chart-legend-${BRUNO}`, "chart-legend-together"]);
      expect(screen.getByRole("button", { name: "Quem gastou" })).toHaveAttribute("aria-pressed", "true");
    });

    it("trocar para Tipo de gasto mostra Essenciais, Livre e Tudo e guarda ?chart=type", async () => {
      const replaceState = vi.spyOn(window.history, "replaceState");
      renderDashboard();
      await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
      expect(legends()).toEqual(["chart-legend-essentials", "chart-legend-free", "chart-legend-total"]);
      expect(screen.getByTestId("chart-legend-total")).toHaveTextContent("Limite R$ 10.000,00");
      expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/control/couple?chart=type");
      await userEvent.click(screen.getByRole("button", { name: "Quem gastou" }));
      expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/control/couple");
      replaceState.mockRestore();
    });

    it("initialView=type abre em Tipo de gasto", () => {
      renderDashboard(EXPENSES, "type");
      expect(legends()).toContain("chart-legend-total");
      expect(screen.getByRole("button", { name: "Tipo de gasto" })).toHaveAttribute("aria-pressed", "true");
    });

    it("uma parte ativa em Tipo de gasto tira o Tudo", async () => {
      renderDashboard(EXPENSES, "type");
      await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
      expect(legends()).toEqual(["chart-legend-free"]);
    });

    it("quem pagou numa pessoa, em Quem gastou, deixa só a linha dela", async () => {
      renderDashboard();
      await userEvent.click(payer("Bruno"));
      expect(legends()).toEqual([`chart-legend-${BRUNO}`]);
    });

    it("categoria e parte filtram os gastos das duas visões", async () => {
      renderDashboard();
      await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
      await userEvent.click(await screen.findByRole("option", { name: "Moradia" }));
      expect(screen.getByText("Aluguel")).toBeInTheDocument();
      expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
      expect(legends()).toHaveLength(3);
      await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
      expect(legends()).toEqual(["chart-legend-essentials", "chart-legend-free", "chart-legend-total"]);
    });
  });
});
