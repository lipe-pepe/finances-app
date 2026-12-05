import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PlannedItemForm, type NewPlannedItem } from "@/features/couple-planning/components/planned-item-form";
import {
  PlannedItemList,
  type PlannedListItem,
} from "@/features/couple-planning/components/planned-item-list";

// Formulário e lista de itens do planejamento do casal (feature 012, FR-009, FR-010): tudo muda só
// na tela, sem chamar o servidor.

const CATEGORIES = [
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" },
  { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Lazer" },
];

function Harness({
  initial = [],
  categoryMode = "none",
  onEditingChange,
}: {
  initial?: PlannedListItem[];
  categoryMode?: "none" | "required" | "optional";
  onEditingChange?: (editing: boolean) => void;
}) {
  const [items, setItems] = useState(initial);
  let counter = items.length;
  return (
    <>
      <PlannedItemForm
        nameLabel="Nome do ganho"
        categoryMode={categoryMode}
        categories={CATEGORIES}
        onAdd={(item: NewPlannedItem) =>
          setItems((current) => [
            ...current,
            { key: `new-${counter++}-${current.length}`, name: item.name, amountCents: item.amountCents, categoryName: item.categoryName },
          ])
        }
      />
      <PlannedItemList
        items={items}
        emptyMessage="Nenhuma fonte de renda registrada."
        showIcons={categoryMode !== "none"}
        onUpdate={(index, values) =>
          setItems((current) => current.map((item, i) => (i === index ? { ...item, ...values } : item)))
        }
        onRemove={(index) => setItems((current) => current.filter((_, i) => i !== index))}
        onEditingChange={onEditingChange}
      />
    </>
  );
}

describe("PlannedItemForm e PlannedItemList", () => {
  it("lista vazia mostra a frase do bloco", () => {
    render(<Harness />);
    expect(screen.getByText("Nenhuma fonte de renda registrada.")).toBeInTheDocument();
  });

  it("adiciona um item com nome e valor e limpa o formulário", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText("Nome do ganho"), "Salário");
    await user.type(screen.getByLabelText(/Valor/), "5000");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText("Salário")).toBeInTheDocument();
    expect(screen.getByText("R$ 5.000,00")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do ganho")).toHaveValue("");
    expect(screen.queryByText("Nenhuma fonte de renda registrada.")).not.toBeInTheDocument();
  });

  it("mostra erro de campo e não adiciona com nome vazio ou valor inválido", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("Informe o valor.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma fonte de renda registrada.")).toBeInTheDocument();
  });

  it("Enter no campo adiciona o item sem enviar o formulário da etapa", async () => {
    const user = userEvent.setup();
    const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <Harness />
      </form>,
    );
    await user.type(screen.getByLabelText("Nome do ganho"), "Freela");
    await user.type(screen.getByLabelText(/Valor/), "100{Enter}");
    expect(await screen.findByText("Freela")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("edita só nome e valor no próprio item e Cancelar volta ao que estava", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initial={[{ key: "a", name: "Salário", amountCents: 500_000, categoryName: null }]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    const group = screen.getByRole("group", { name: "Editar Salário" });
    const name = within(group).getByLabelText("Nome");
    await user.clear(name);
    await user.type(name, "Salário novo");
    await user.click(within(group).getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Salário")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    const again = screen.getByRole("group", { name: "Editar Salário" });
    const amount = within(again).getByLabelText(/Valor/);
    await user.clear(amount);
    await user.type(amount, "6000");
    await user.click(within(again).getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("R$ 6.000,00")).toBeInTheDocument();
  });

  it("não deixa salvar a edição com valor inválido", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ key: "a", name: "Salário", amountCents: 500_000 }]} />);
    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    const group = screen.getByRole("group", { name: "Editar Salário" });
    await user.clear(within(group).getByLabelText(/Valor/));
    await user.click(within(group).getByRole("button", { name: "Salvar" }));
    expect(await within(group).findByText("Informe o valor.")).toBeInTheDocument();
  });

  it("apaga o item", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ key: "a", name: "Salário", amountCents: 500_000 }]} />);
    await user.click(screen.getByRole("button", { name: "Apagar Salário" }));
    expect(screen.queryByText("Salário")).not.toBeInTheDocument();
    expect(screen.getByText("Nenhuma fonte de renda registrada.")).toBeInTheDocument();
  });

  it("avisa quando há item em edição", async () => {
    const user = userEvent.setup();
    const onEditingChange = vi.fn();
    render(
      <Harness
        initial={[{ key: "a", name: "Salário", amountCents: 500_000 }]}
        onEditingChange={onEditingChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    expect(onEditingChange).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onEditingChange).toHaveBeenLastCalledWith(false);
  });

  it("com categoria obrigatória, exige escolher e mostra só o ícone com tooltip (feature 022, FR-015)", async () => {
    const user = userEvent.setup();
    render(<Harness categoryMode="required" />);
    await user.type(screen.getByLabelText("Nome do ganho"), "Aluguel");
    await user.type(screen.getByLabelText(/Valor/), "1500");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("Selecione uma categoria.")).toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Categoria" }));
    await user.click(await screen.findByRole("option", { name: "Moradia" }));
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("Aluguel")).toBeInTheDocument();
    // O ícone é um botão com o nome da categoria; o nome não aparece em texto embaixo do item
    expect(screen.getByRole("button", { name: "Moradia" })).toBeInTheDocument();
    expect(screen.queryByText("Moradia")).not.toBeInTheDocument();
  });

  it("com categoria opcional, adiciona sem categoria", async () => {
    const user = userEvent.setup();
    render(<Harness categoryMode="optional" />);
    await user.type(screen.getByLabelText("Nome do ganho"), "Viagem");
    await user.type(screen.getByLabelText(/Valor/), "300");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("Viagem")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sem categoria" })).toBeInTheDocument();
  });

  it("o botão Adicionar e os botões da edição ficam alinhados aos campos na tela larga (feature 022, FR-016)", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ key: "a", name: "Salário", amountCents: 500_000, categoryName: null }]} />);
    const add = screen.getByRole("button", { name: "Adicionar" });
    expect(add).not.toHaveClass("tablet:mt-6.5");
    // O espaçador tem a mesma altura do rótulo dos campos e só aparece a partir de tablet
    const spacer = add.parentElement?.querySelector("span[aria-hidden='true']");
    expect(spacer).toHaveClass("hidden", "tablet:block", "text-sm", "leading-none");

    await user.click(screen.getByRole("button", { name: "Editar Salário" }));
    const save = screen.getByRole("button", { name: "Salvar" });
    const editSpacer = save.parentElement?.parentElement?.querySelector(":scope > span[aria-hidden='true']");
    expect(editSpacer).toHaveClass("hidden", "tablet:block", "text-sm", "leading-none");
    expect(save.parentElement).not.toHaveClass("tablet:mt-6.5");
  });
});
