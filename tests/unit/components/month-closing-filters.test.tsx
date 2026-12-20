import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

// O gráfico expõe quantos pontos (dias) recebeu, para conferir que vai até o último dia do mês
vi.mock("recharts", async (importOriginal) => {
  const { rechartsMock } = await import("../../setup/closing-fixtures");
  const base = await rechartsMock(importOriginal);
  return {
    ...base,
    ComposedChart: ({ data }: { data: unknown[]; children?: ReactNode }) => (
      <div data-testid="chart" data-points={data.length} />
    ),
  };
});
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { CoupleMonthClosingView } from "@/features/month-closing/components/couple-month-closing-view";
import { MonthClosingView } from "@/features/month-closing/components/month-closing-view";
import { CATEGORIES, coupleControl, individualClosed } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Filtros do Fechamento (spec 025, US5, SC-006): gráfico, resumo, lista e total mudam juntos

function listSection() {
  return screen.getByRole("heading", { name: "Gastos do mês" }).closest("section") as HTMLElement;
}

function expectShown(names: string[], total: string) {
  const list = listSection();
  expect(within(list).getAllByRole("listitem").map((item) => item.querySelector(".font-semibold")?.textContent)).toEqual(
    names,
  );
  expect(within(list).getByText(`Total dos gastos exibidos (${names.length})`).parentElement).toHaveTextContent(total);
}

async function chooseCategory(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

describe("Fechamento individual — filtros", () => {
  function renderIndividual() {
    return renderWithI18n(
      <MonthClosingView
        data={individualClosed()}
        categories={CATEGORIES}
        newMonth="2026-11-01"
        currentPlanned={false}
        planHref="/planning"
      />,
    );
  }

  it("sem filtro, o total exibido é a soma de todos os gastos", () => {
    renderIndividual();
    expectShown(["Cinema", "Mercado", "Aluguel"], "R$ 2.100,00");
  });

  it("a categoria muda a lista e o total", async () => {
    renderIndividual();
    await chooseCategory("Alimentação");
    expectShown(["Cinema", "Mercado"], "R$ 600,00");
  });

  it("a parte muda a lista e o total", async () => {
    renderIndividual();
    await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
    expectShown(["Cinema"], "R$ 200,00");
  });

  it("categoria e parte juntas; sem nenhum gasto o total é R$ 0,00", async () => {
    renderIndividual();
    await chooseCategory("Alimentação");
    await userEvent.click(screen.getByRole("button", { name: /^Gastos Essenciais,/ }));
    expectShown(["Mercado"], "R$ 400,00");
    await userEvent.click(screen.getByRole("button", { name: /^Gastos Essenciais,/ }));
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
    const list = listSection();
    expect(within(list).getByText("Nenhum gasto registrado")).toBeInTheDocument();
    expect(within(list).getByText("Total dos gastos exibidos (0)").parentElement).toHaveTextContent("R$ 0,00");
  });

  it("o gráfico vai até o último dia do mês fechado, não até hoje", () => {
    renderIndividual();
    expect(screen.getByTestId("chart")).toHaveAttribute("data-points", "31");
  });
});

describe("Fechamento do casal — filtros", () => {
  function renderCouple() {
    setTestUrl("/pt-BR?view=couple");
    return renderWithI18n(
      <CoupleMonthClosingView control={coupleControl()} settled={false} newMonth="2026-11-01" currentPlanned={false} />,
    );
  }

  it("'Quem gastou': tocar numa pessoa filtra a lista e o total", async () => {
    renderCouple();
    expectShown(["Cinema", "Mercado", "Aluguel"], "R$ 3.000,00");
    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    expectShown(["Cinema", "Aluguel"], "R$ 2.500,00");
  });

  it("'Tipo de gasto': tocar numa parte filtra, e trocar de visão desfaz a pessoa e mantém a categoria", async () => {
    renderCouple();
    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    await chooseCategory("Alimentação");
    expectShown(["Cinema"], "R$ 500,00");
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    // A pessoa saiu; a categoria ficou
    expectShown(["Cinema", "Mercado"], "R$ 1.000,00");
    await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
    expectShown(["Cinema"], "R$ 500,00");
  });

  it("o gráfico vai até o último dia do mês fechado", () => {
    renderCouple();
    expect(screen.getByTestId("chart")).toHaveAttribute("data-points", "31");
  });
});
