import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) =>
  (await import("../../setup/closing-fixtures")).rechartsMock(importOriginal),
);
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { CoupleMonthClosingView } from "@/features/month-closing/components/couple-month-closing-view";
import { coupleControl } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Fechamento do casal (spec 025, US2): ordem do FR-006, "Ver gráfico por" e lista somente leitura

function renderView(props: Partial<Parameters<typeof CoupleMonthClosingView>[0]> = {}) {
  setTestUrl("/pt-BR?view=couple");
  return renderWithI18n(
    <CoupleMonthClosingView
      control={coupleControl()}
      settled={false}
      newMonth="2026-11-01"
      currentPlanned={false}
      {...props}
    />,
  );
}

describe("CoupleMonthClosingView", () => {
  it("segue a ordem do FR-006 com os blocos do casal", () => {
    renderView();
    const title = screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" });
    expect(title.closest("header")).toHaveTextContent("R$ 3.000,00");
    const blocks = [
      title,
      screen.getByText(/Vocês economizaram|Vocês gastaram/),
      screen.getByRole("heading", { name: "Cada um na sua parte" }),
      screen.getByRole("heading", { name: "Acerto entre vocês" }),
      screen.getByRole("group", { name: "Ver gráfico por" }),
      screen.getByRole("heading", { name: "Gastos do mês" }),
      screen.getByRole("link", { name: "Planejar novembro" }),
    ];
    for (let index = 1; index < blocks.length; index += 1) {
      expect(blocks[index - 1].compareDocumentPosition(blocks[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("resultado no plural: gastou exatamente o planejado quando bate", () => {
    renderView();
    expect(screen.getByText("Vocês gastaram exatamente o planejado")).toBeInTheDocument();
  });

  it("mostra o acerto: Ana deve R$ 780,00 a Bruno", () => {
    renderView();
    expect(screen.getByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument();
  });

  it("a lista não tem editar nem apagar e mostra 'Pago por'", () => {
    renderView();
    const list = screen.getByRole("heading", { name: "Gastos do mês" }).closest("section") as HTMLElement;
    expect(within(list).getAllByText(/Pago por/).length).toBeGreaterThan(0);
    expect(within(list).queryByRole("button", { name: /Editar|Apagar/ })).not.toBeInTheDocument();
    expect(within(list).getByText("Total dos gastos exibidos (3)")).toBeInTheDocument();
  });

  it("trocar para 'Tipo de gasto' mostra as partes", async () => {
    renderView();
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(screen.getByRole("group", { name: "Partes do Momento Presente" })).toBeInTheDocument();
  });

  it("com o mês corrente já planejado, sem o bloco 'Planejar <mês novo>'", () => {
    renderView({ currentPlanned: true });
    expect(screen.queryByRole("link", { name: /^Planejar/ })).not.toBeInTheDocument();
  });

  it("o botão de planejar leva ao fluxo do casal", () => {
    renderView();
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toHaveAttribute("href", "/pt-BR/couple-planning");
  });
});
