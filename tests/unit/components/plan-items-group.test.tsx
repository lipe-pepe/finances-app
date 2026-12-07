import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { PlanItemsGroup, type PlanGroupItem } from "@/features/couple-planning/components/plan-items-group";
import { renderWithI18n } from "../../setup/i18n";

// Grupo editável comum às páginas de planejamento do casal e individual (feature 022, research R3)

const HOUSING = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" };
const ITEMS: PlanGroupItem[] = [
  { id: "e1", name: "Aluguel", amountCents: 150_000, categoryName: "Moradia" },
  { id: "e2", name: "Luz", amountCents: 20_000, categoryName: "Moradia" },
];
const OK = { ok: true as const, data: undefined };

function renderGroup(overrides: Partial<Parameters<typeof PlanItemsGroup>[0]> = {}) {
  const props = {
    title: "Gastos essenciais",
    dotClass: "bg-part-essentials",
    nameLabel: "Nome do gasto",
    categoryMode: "required" as const,
    categories: [HOUSING],
    items: ITEMS,
    emptyMessage: "Nenhum gasto essencial registrado.",
    totalLabel: "Total dos gastos essenciais",
    onCreate: vi.fn().mockResolvedValue(OK),
    onUpdate: vi.fn().mockResolvedValue(OK),
    deleteAction: vi.fn().mockResolvedValue(OK),
    ...overrides,
  };
  renderWithI18n(<PlanItemsGroup {...props} />);
  return props;
}

describe("PlanItemsGroup", () => {
  it("o seletor de desejos fica na mesma linha do título (FR-017)", () => {
    renderGroup({ listPicker: <button type="button">Adicionar da lista de desejos</button> });
    const header = screen.getByRole("heading", { name: "Gastos essenciais", level: 4 }).parentElement as HTMLElement;
    expect(header).toHaveClass("justify-between");
    expect(within(header).getByRole("button", { name: "Adicionar da lista de desejos" })).toBeInTheDocument();
  });

  it("adicionar chama onCreate com nome, valor em centavos e categoria", async () => {
    const user = userEvent.setup();
    const props = renderGroup();
    await user.type(screen.getByLabelText("Nome do gasto"), "Internet");
    await user.type(screen.getByLabelText(/Valor/), "100");
    await user.click(screen.getByRole("combobox", { name: "Categoria" }));
    await user.click(await screen.findByRole("option", { name: "Moradia" }));
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() =>
      expect(props.onCreate).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Internet", amountCents: 10_000, categoryId: HOUSING.id }),
      ),
    );
  });

  it("editar chama onUpdate com o id, o nome e o valor novos", async () => {
    const user = userEvent.setup();
    const props = renderGroup();
    await user.click(screen.getByRole("button", { name: "Editar Luz" }));
    const name = screen.getByDisplayValue("Luz");
    await user.clear(name);
    await user.type(name, "Energia");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(props.onUpdate).toHaveBeenCalledWith("e2", { name: "Energia", amountCents: 20_000 }));
  });

  it("apagar pede confirmação e chama deleteAction com o id", async () => {
    const user = userEvent.setup();
    const props = renderGroup();
    await user.click(screen.getByRole("button", { name: "Apagar Aluguel" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(props.deleteAction).toHaveBeenCalledWith("e1"));
  });

  it("mostra o erro quando a gravação falha", async () => {
    const user = userEvent.setup();
    renderGroup({ onCreate: vi.fn().mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } }) });
    await user.type(screen.getByLabelText("Nome do gasto"), "Internet");
    await user.type(screen.getByLabelText(/Valor/), "100");
    await user.click(screen.getByRole("combobox", { name: "Categoria" }));
    await user.click(await screen.findByRole("option", { name: "Moradia" }));
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
  });

  it("o total soma os itens e o valor extra", () => {
    renderGroup({ extraTotalCents: 5_000 });
    expect(screen.getByText("Total dos gastos essenciais").parentElement).toHaveTextContent("R$ 1.750,00");
  });

  it("sem itens mostra a mensagem de vazio", () => {
    renderGroup({ items: [] });
    expect(screen.getByText("Nenhum gasto essencial registrado.")).toBeInTheDocument();
  });

  it("com a linha do casal acima, a lista vazia não mostra a mensagem", () => {
    renderGroup({ items: [], leading: <ul><li>Gastos do Casal</li></ul> });
    expect(screen.getByText("Gastos do Casal")).toBeInTheDocument();
    expect(screen.queryByText("Nenhum gasto essencial registrado.")).not.toBeInTheDocument();
  });
});
