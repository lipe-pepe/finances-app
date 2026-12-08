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
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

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
import { setTestUrl } from "../../setup/search-params";

// Painel do Controle do casal (feature 016, FR-009, FR-010, FR-010a)

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const FOOD = "1c7f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const HOUSING = "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const CATEGORIES = [
  { id: FOOD, name: "Alimentação" },
  { id: HOUSING, name: "Moradia" },
];
const PEOPLE: [CoupleControlPerson, CoupleControlPerson] = [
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
  setTestUrl(`/pt-BR/control?view=couple&chart=${initialView}`);
  return render(
    <CoupleControlDashboard
      today="2026-11-09"
      categories={CATEGORIES}
      people={PEOPLE}
      expenses={expenses}
      partPercentages={PERCENTAGES}
      presentLimitCents={1000000}
      partLimitCents={PART_LIMITS}
    />,
  );
}

const legends = () => screen.getAllByTestId(/^chart-legend-/).map((item) => item.dataset.testid);
const peopleBar = () => screen.getByRole("group", { name: "Pessoas do casal" });
const partsBar = () => screen.getByRole("group", { name: "Partes do Momento Presente" });
const listRegion = () => screen.getByRole("region", { name: "Gastos do mês" });

describe("CoupleControlDashboard (features 016, 017 e 018)", () => {
  it("não tem o filtro de quem pagou; o seletor de visão vem antes da categoria", () => {
    renderDashboard();
    expect(screen.queryByRole("group", { name: "Quem pagou" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Todos" })).not.toBeInTheDocument();
    const toggle = screen.getByRole("group", { name: "Ver gráfico por" });
    const category = screen.getByRole("combobox", { name: "Categoria" });
    expect(toggle.compareDocumentPosition(category) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("region", { name: /novembro/i }).contains(toggle)).toBe(true);
  });

  it("Quem gastou (padrão): barra com Ana e Bruno, sem o botão Juntos, e o gráfico das pessoas e de Juntos", () => {
    renderDashboard();
    expect(screen.getByRole("button", { name: "Quem gastou" })).toHaveAttribute("aria-pressed", "true");
    const bar = within(peopleBar());
    expect(bar.getByRole("button", { name: /^Ana,/ })).toBeInTheDocument();
    expect(bar.getByRole("button", { name: /^Bruno,/ })).toBeInTheDocument();
    expect(bar.queryByRole("button", { name: /^Juntos,/ })).not.toBeInTheDocument();
    expect(legends()).toEqual([`chart-legend-${ANA}`, `chart-legend-${BRUNO}`, "chart-legend-together"]);
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 4.250,00");
    const list = within(listRegion());
    expect(list.getByText("Mercado")).toBeInTheDocument();
    expect(list.getByText("Pago por Ana")).toBeInTheDocument();
    expect(list.getAllByText("Pago por Bruno")).toHaveLength(2);
  });

  it("tocar em Bruno filtra resumo, gráfico e lista; tocar de novo volta ao casal", async () => {
    renderDashboard();
    await userEvent.click(within(peopleBar()).getByRole("button", { name: /^Bruno,/ }));
    expect(summaryValue("Limite")).toBe("R$ 4.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 3.050,00");
    expect(legends()).toEqual([`chart-legend-${BRUNO}`]);
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
    expect(screen.getByText("Aluguel")).toBeInTheDocument();

    await userEvent.click(within(peopleBar()).getByRole("button", { name: /^Bruno,/ }));
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
    expect(screen.getByText("Mercado")).toBeInTheDocument();
  });

  it("Tipo de gasto: barra por parte com % do limite e gráfico com Essenciais, Livre e Tudo", async () => {
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(screen.queryByRole("group", { name: "Pessoas do casal" })).not.toBeInTheDocument();
    expect(within(partsBar()).getByRole("button", { name: /^Livre, 40% do limite,/ })).toBeInTheDocument();
    expect(legends()).toEqual(["chart-legend-essentials", "chart-legend-free", "chart-legend-total"]);
    expect(screen.getByTestId("chart-legend-total")).toHaveTextContent("Limite R$ 10.000,00");
  });

  it("tocar em Livre filtra resumo, gráfico (sem Tudo) e lista", async () => {
    renderDashboard(EXPENSES, "type");
    await userEvent.click(within(partsBar()).getByRole("button", { name: /^Livre,/ }));
    expect(legends()).toEqual(["chart-legend-free"]);
    expect(summaryValue("Limite")).toBe("R$ 4.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 50,00");
    expect(screen.getByText("Cinema")).toBeInTheDocument();
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();
  });

  it("trocar de visão desfaz a pessoa e a parte; a categoria continua", async () => {
    renderDashboard();
    await userEvent.click(within(peopleBar()).getByRole("button", { name: /^Bruno,/ }));
    await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
    await userEvent.click(await screen.findByRole("option", { name: "Alimentação" }));
    expect(screen.getByText("Cinema")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    // Bruno foi desfeito (Mercado, da Ana, volta) e a categoria Moradia continua de fora
    expect(screen.getByText("Mercado")).toBeInTheDocument();
    expect(screen.queryByText("Aluguel")).not.toBeInTheDocument();
    await userEvent.click(within(partsBar()).getByRole("button", { name: /^Livre,/ }));
    expect(screen.queryByText("Mercado")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Quem gastou" }));
    expect(screen.getByText("Mercado")).toBeInTheDocument();
    expect(screen.getByText("Cinema")).toBeInTheDocument();
    expect(screen.queryByText("Aluguel")).not.toBeInTheDocument();
    // De volta à visão do casal: nenhuma pessoa selecionada (feature 022, FR-011)
    expect(within(peopleBar()).getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("a troca de visão guarda ?chart=type no endereço e some com ele em Quem gastou", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    renderDashboard();
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/control?view=couple&chart=type");
    await userEvent.click(screen.getByRole("button", { name: "Quem gastou" }));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/control?view=couple&chart=people");
    replaceState.mockRestore();
  });

  it("initialView=type abre em Tipo de gasto", () => {
    renderDashboard(EXPENSES, "type");
    expect(screen.getByRole("button", { name: "Tipo de gasto" })).toHaveAttribute("aria-pressed", "true");
    expect(legends()).toContain("chart-legend-total");
  });

  it("pessoa sem gastos: uso zerado e estado vazio", async () => {
    renderDashboard(EXPENSES.filter((item) => item.paidByUserId === ANA));
    await userEvent.click(within(peopleBar()).getByRole("button", { name: /^Bruno,/ }));
    expect(screen.getByText("Nenhum gasto registrado")).toBeInTheDocument();
    expect(summaryValue("Gasto")).toBe("R$ 0,00");
  });

  it("na troca de idioma, a pessoa continua escolhida; id inválido volta ao casal", async () => {
    sessionStorage.setItem("locale-switch-carry", JSON.stringify({ "coupleControl.person": BRUNO }));
    const first = renderDashboard();
    await waitFor(() => expect(legends()).toEqual([`chart-legend-${BRUNO}`]));
    first.unmount();

    sessionStorage.setItem("locale-switch-carry", JSON.stringify({ "coupleControl.person": "invalido" }));
    renderDashboard();
    await waitFor(() =>
      expect(legends()).toEqual([`chart-legend-${ANA}`, `chart-legend-${BRUNO}`, "chart-legend-together"]),
    );
  });
});
