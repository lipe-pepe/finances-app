import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: () => null,
    Line: () => null,
    ReferenceLine: () => null,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

vi.mock("@/features/control/actions", () => ({ createActualExpense: vi.fn(), updateActualExpense: vi.fn() }));
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { CoupleHomeView } from "@/features/couple-home/components/couple-home-view";
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { renderWithI18n } from "../../setup/i18n";

// Aba Casal no mês (feature 014): avisos, painel e estados

const ANA = { userId: "a", firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600_000 } as const;
const BRUNO = { userId: "b", firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400_000 } as const;

const CATEGORIES = [{ id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Alimentação" }];

// Controle do casal do mês fechado de outubro (feature 025)
const CLOSING: CoupleMonthControl = {
  month: "2026-10-01",
  categories: CATEGORIES,
  people: [ANA, BRUNO],
  expenses: [
    {
      id: "e1",
      name: "Mercado",
      amountCents: 590_000,
      categoryId: CATEGORIES[0].id,
      categoryName: "Alimentação",
      spentOn: "2026-10-05",
      part: "essentials",
      source: "couple",
      paidByUserId: "a",
    },
    {
      id: "e2",
      name: "Cinema",
      amountCents: 455_000,
      categoryId: CATEGORIES[0].id,
      categoryName: "Alimentação",
      spentOn: "2026-10-06",
      part: "free",
      source: "couple",
      paidByUserId: "b",
    },
  ],
  presentLimitCents: 1_000_000,
  partLimitCents: { essentials: 700_000, free: 300_000 },
  partPercentages: { essentials: 70, free: 30 },
};

function makeData(overrides: Partial<CoupleHomeMonthData> = {}): CoupleHomeMonthData {
  return {
    month: "2026-11-01",
    status: "open",
    people: [ANA, BRUNO],
    togetherLimitCents: 1_000_000,
    expenses: [
      { userId: "a", amountCents: 590_000, spentOn: "2026-11-05", part: "essentials" },
      { userId: "b", amountCents: 455_000, spentOn: "2026-11-06", part: "free" },
    ],
    personalPlanningPending: false,
    ...overrides,
  };
}

describe("CoupleHomeView — avisos (US2)", () => {
  it("avisa quem passou do limite e ninguém mais", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Bruno gastou R$ 550,00 além do planejado.");
    expect(status).not.toHaveTextContent("Ana gastou");
  });

  it("o aviso continua com o filtro em outra pessoa", async () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: /^Ana,/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Bruno gastou R$ 550,00 além do planejado.");
  });

  it("gasto igual ao limite não gera aviso", () => {
    const data = makeData({
      expenses: [
        { userId: "a", amountCents: 600_000, spentOn: "2026-11-05", part: "essentials" },
        { userId: "b", amountCents: 400_000, spentOn: "2026-11-06", part: "free" },
      ],
    });
    renderWithI18n(<CoupleHomeView data={data} today="2026-11-13" categories={CATEGORIES} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("CoupleHomeView — registro do gasto do casal (US3)", () => {
  it("no mês atual mostra a coluna 'Registrar gasto do casal' com o formulário e o botão fixo", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    expect(screen.getByRole("heading", { name: "Registrar gasto do casal" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do gasto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar gasto do casal" })).toBeInTheDocument();
  });

  it("num mês fechado não há formulário nem botão fixo", () => {
    renderWithI18n(
      <CoupleHomeView data={makeData({ status: "closed" })} today="2026-12-05" categories={CATEGORIES} />,
    );
    expect(screen.queryByLabelText("Nome do gasto")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar gasto do casal" })).not.toBeInTheDocument();
  });
});

describe("CoupleHomeView — estados do mês (US4)", () => {
  function renderState(status: CoupleHomeMonthData["status"], month = "2026-10-01") {
    return renderWithI18n(
      <CoupleHomeView
        data={makeData({ status, month })}
        today="2026-11-13"
        categories={CATEGORIES}
        currentMonth="2026-11-01"
        closing={status === "closed" ? CLOSING : null}
      />,
    );
  }

  // Desde a feature 025 o mês fechado mostra o Fechamento do casal, sem formulário nem botão fixo
  it("mês fechado: o Fechamento do casal, sem formulário nem botão fixo", () => {
    renderState("closed");
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cada um na sua parte" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Nome do gasto")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar gasto do casal" })).not.toBeInTheDocument();
  });

  it("mês atual sem planejamento: 'Faça o planejamento de <mês>' e Planejar para o fluxo do casal", () => {
    renderState("unplanned", "2026-11-01");
    expect(screen.getByRole("heading", { name: "Faça o planejamento de novembro" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planejar" })).toHaveAttribute("href", "/pt-BR/couple-planning");
    expect(screen.queryByRole("group", { name: "Pessoas do casal" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Nome do gasto")).not.toBeInTheDocument();
  });

  it("mês fechado nunca planejado: aviso e botão Planejar <mês novo> (feature 025)", () => {
    renderState("closedUnplanned");
    expect(screen.getByRole("status")).toHaveTextContent("Vocês não fizeram planejamento e controle em outubro de 2026");
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute("href", "/pt-BR/couple-planning");
  });
});

describe("CoupleHomeView — acessibilidade (T045)", () => {
  it("a legenda de pessoas é um grupo nomeado e o gráfico tem o resumo de cada série em texto", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    expect(screen.getByRole("group", { name: "Pessoas do casal" })).toBeInTheDocument();
    const figure = screen.getByRole("img");
    const caption = document.getElementById(figure.getAttribute("aria-labelledby") ?? "");
    expect(caption).toHaveClass("sr-only");
    expect(caption).toHaveTextContent("Ana: gasto acumulado de R$ 5.900,00 de um limite de R$ 6.000,00.");
    expect(caption).toHaveTextContent(
      "Bruno: gasto acumulado de R$ 4.550,00 de um limite de R$ 4.000,00. Acima do limite.",
    );
    expect(caption).toHaveTextContent("Juntos: gasto acumulado de R$ 10.450,00 de um limite de R$ 10.000,00.");
  });

  it("a cor de cada pessoa nunca vem sozinha: o primeiro nome está no botão, no aviso e no resumo", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    const group = screen.getByRole("group", { name: "Pessoas do casal" });
    expect(group).toHaveTextContent("Ana");
    expect(group).toHaveTextContent("Bruno");
    expect(screen.getByRole("status")).toHaveTextContent("Bruno");
  });
});

describe("CoupleHomeView — planejamento individual pendente (feature 015, US3)", () => {
  it("mostra o aviso com o mês e o botão que leva à página Planejamento", () => {
    renderWithI18n(
      <CoupleHomeView data={makeData({ personalPlanningPending: true })} today="2026-11-13" categories={CATEGORIES} />,
    );
    expect(screen.getByText("Falta o seu planejamento individual de novembro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fazer planejamento individual" })).toHaveAttribute(
      "href",
      "/pt-BR/planning?view=individual",
    );
  });

  it("o aviso vem acima dos avisos de limite", () => {
    renderWithI18n(
      <CoupleHomeView data={makeData({ personalPlanningPending: true })} today="2026-11-13" categories={CATEGORIES} />,
    );
    const notice = screen.getByText("Falta o seu planejamento individual de novembro");
    const overLimit = screen.getByText("Bruno gastou R$ 550,00 além do planejado.");
    expect(notice.compareDocumentPosition(overLimit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sem pendência, nada aparece", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" categories={CATEGORIES} />);
    expect(screen.queryByText(/Falta o seu planejamento individual/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Fazer planejamento individual" })).not.toBeInTheDocument();
  });

  it("em inglês, usa os textos do dicionário", () => {
    renderWithI18n(
      <CoupleHomeView data={makeData({ personalPlanningPending: true })} today="2026-11-13" categories={CATEGORIES} />,
      { locale: "en-US" },
    );
    expect(screen.getByText("Your individual plan for November is missing")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Make individual plan" })).toBeInTheDocument();
  });
});
