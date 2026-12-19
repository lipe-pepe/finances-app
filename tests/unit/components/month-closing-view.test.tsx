import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) =>
  (await import("../../setup/closing-fixtures")).rechartsMock(importOriginal),
);
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { MonthClosingView } from "@/features/month-closing/components/month-closing-view";
import { CATEGORIES, individualClosed } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";

// Fechamento individual (spec 025, US1): ordem do FR-006, aviso, lista somente leitura e FR-030

function renderView(props: Partial<Parameters<typeof MonthClosingView>[0]> = {}) {
  return renderWithI18n(
    <MonthClosingView
      data={individualClosed()}
      categories={CATEGORIES}
      newMonth="2026-11-01"
      currentPlanned={false}
      planHref="/planning?view=individual"
      {...props}
    />,
  );
}

describe("MonthClosingView", () => {
  it("mostra título com o total, aviso, resultado, gráfico, lista e botão, nesta ordem (FR-006)", () => {
    const { container } = renderView();
    const title = screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" });
    const header = title.closest("header");
    expect(header).toHaveTextContent("Total gasto");
    expect(header).toHaveTextContent("R$ 2.100,00");
    expect(header).toHaveTextContent("Este mês está fechado. Os gastos não podem ser editados.");

    const result = screen.getByText(/Você economizou R\$ 900,00/);
    const chart = screen.getByRole("img");
    const listTitle = screen.getByRole("heading", { name: "Gastos do mês" });
    const cta = screen.getByRole("link", { name: "Planejar novembro" });
    const order = [title, result, chart, listTitle, cta];
    for (let index = 1; index < order.length; index += 1) {
      expect(order[index - 1].compareDocumentPosition(order[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(container.querySelectorAll("form")).toHaveLength(0);
  });

  it("a lista não tem editar nem apagar e traz o total dos gastos exibidos", () => {
    renderView();
    expect(screen.getByText("Aluguel")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar|Apagar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Registrar gasto/ })).not.toBeInTheDocument();
    expect(screen.getByText("Total dos gastos exibidos (3)")).toBeInTheDocument();
  });

  it("o botão leva ao fluxo de planejamento da aba", () => {
    renderView({ planHref: "/personal-planning" });
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute(
      "href",
      "/pt-BR/personal-planning",
    );
  });

  it("com o mês corrente já planejado, o bloco 'Planejar <mês novo>' some (FR-030)", () => {
    renderView({ currentPlanned: true });
    expect(screen.queryByRole("link", { name: /^Planejar/ })).not.toBeInTheDocument();
  });

  it("gasto acima do planejado vira alerta", () => {
    renderView({
      data: individualClosed({
        actualExpenses: [
          { id: "x", name: "Reforma", amountCents: 350_000, categoryId: CATEGORIES[0].id, categoryName: "Alimentação", spentOn: "2026-10-03", part: "essentials", source: "personal" },
        ],
      }),
    });
    const status = screen.getAllByRole("status")[0];
    expect(status).toHaveTextContent("Você gastou R$ 500,00 além do planejado");
    expect(within(status).queryByText(/economizou/)).not.toBeInTheDocument();
  });

  it("mês sem gasto: economizou o planejado inteiro e 'Nenhum gasto registrado'", () => {
    renderView({ data: individualClosed({ actualExpenses: [] }) });
    expect(screen.getByText(/Você economizou R\$ 3\.000,00/)).toBeInTheDocument();
    expect(screen.getByText("Nenhum gasto registrado")).toBeInTheDocument();
    expect(screen.getByText("Total dos gastos exibidos (0)")).toBeInTheDocument();
  });
});
