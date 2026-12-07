import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createListItem = vi.fn();
const updateListItem = vi.fn();
const push = vi.fn();
const refresh = vi.fn();
vi.mock("@/features/lists/actions", () => ({
  createListItem: (...args: unknown[]) => createListItem(...args),
  updateListItem: (...args: unknown[]) => updateListItem(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

import { ToastProvider } from "@/components/toast";
import { ListItemForm } from "@/features/lists/components/list-item-form";
import type { ListItem } from "@/features/lists/queries";
import { renderWithI18n } from "../../setup/i18n";

// Formulário de desejo (feature 021, T016; categoria obrigatória na feature 022, FR-022)

const CLOTHING = { id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", name: "Vestuário" };
const HOUSING = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" };
const CATEGORIES = [HOUSING, CLOTHING];

const WISH: ListItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Camisa",
  amountCents: 12000,
  kind: "wish",
  url: "https://loja.com/camisa",
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: false,
};

function renderForm(ui: React.ReactElement) {
  return renderWithI18n(<ToastProvider>{ui}</ToastProvider>);
}

async function chooseCategory(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Categoria" }));
  await userEvent.click(await screen.findByRole("option", { name }));
}

async function fill({ name, amount, url }: { name?: string; amount?: string; url?: string }) {
  if (name !== undefined) {
    await userEvent.clear(screen.getByLabelText("Nome"));
    if (name) await userEvent.type(screen.getByLabelText("Nome"), name);
  }
  if (amount !== undefined) {
    await userEvent.clear(screen.getByLabelText("Valor (R$)"));
    if (amount) await userEvent.type(screen.getByLabelText("Valor (R$)"), amount);
  }
  if (url !== undefined) {
    await userEvent.clear(screen.getByLabelText("Link (opcional)"));
    if (url) await userEvent.type(screen.getByLabelText("Link (opcional)"), url);
  }
}

describe("ListItemForm", () => {
  beforeEach(() => {
    createListItem.mockReset();
    updateListItem.mockReset();
    push.mockReset();
    refresh.mockReset();
  });

  it("não mostra mais o texto de ajuda do link (feature 022, FR-027)", () => {
    renderForm(<ListItemForm kind="wish" mode="create" scope="individual" categories={CATEGORIES} />);
    expect(screen.queryByText(/o link abre em uma nova aba/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Link (opcional)")).not.toHaveAttribute("aria-describedby");
  });

  it("sem categoria mostra o erro e não chama a action (feature 022, FR-022)", async () => {
    renderForm(<ListItemForm kind="wish" mode="create" scope="individual" categories={CATEGORIES} />);
    await fill({ name: "Camisa", amount: "120,00" });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(await screen.findByText("Selecione uma categoria.")).toBeInTheDocument();
    expect(createListItem).not.toHaveBeenCalled();
  });

  it("cria com escopo, nome, valor, categoria, link e idioma; mostra o toast e limpa o formulário", async () => {
    createListItem.mockResolvedValue({ ok: true, data: { id: "1" } });
    renderForm(<ListItemForm kind="wish" mode="create" scope="couple" categories={CATEGORIES} />);
    await fill({ name: "Sofá", amount: "1.200,00", url: "loja.com/sofa" });
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(createListItem).toHaveBeenCalledWith({
      scope: "couple",
      name: "Sofá",
      amount: "1.200,00",
      categoryId: HOUSING.id,
      kind: "wish",
      url: "loja.com/sofa",
      locale: "pt-BR",
    });
    expect(await screen.findByText("Item adicionado.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Nome")).toHaveValue(""));
  });

  it("mostra os erros de campo: nome vazio, valor zero e link inválido", async () => {
    renderForm(<ListItemForm kind="wish" mode="create" scope="individual" categories={CATEGORIES} />);
    await fill({ amount: "0", url: "javascript:alert(1)" });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("O valor deve ser maior que zero.")).toBeInTheDocument();
    expect(
      screen.getByText("Informe um link que comece com http:// ou https://."),
    ).toBeInTheDocument();
    expect(createListItem).not.toHaveBeenCalled();
  });

  it("o modo editar abre preenchido e Cancelar não chama a action", async () => {
    renderForm(<ListItemForm kind="wish" mode="edit" scope="individual" item={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    expect(screen.getByLabelText("Nome")).toHaveValue("Camisa");
    expect(screen.getByLabelText("Valor (R$)")).toHaveValue("120,00");
    expect(screen.getByLabelText("Link (opcional)")).toHaveValue("https://loja.com/camisa");
    // A categoria atual vem selecionada
    expect(screen.getByRole("combobox", { name: "Categoria" })).toHaveTextContent("Vestuário");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(updateListItem).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Editar Camisa" })).toBeInTheDocument();
  });

  it("salvar a edição chama updateListItem com o id", async () => {
    updateListItem.mockResolvedValue({ ok: true, data: { id: WISH.id } });
    renderForm(<ListItemForm kind="wish" mode="edit" scope="individual" item={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    await fill({ name: "Camisa azul" });
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(updateListItem).toHaveBeenCalledWith({
      scope: "individual",
      id: WISH.id,
      name: "Camisa azul",
      amount: "120,00",
      categoryId: CLOTHING.id,
      kind: "wish",
      url: "https://loja.com/camisa",
      locale: "pt-BR",
    });
    expect(await screen.findByText("Item atualizado.")).toBeInTheDocument();
  });

  it("NOT_FOUND mostra 'Este item não existe mais' e atualiza a página", async () => {
    updateListItem.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } });
    renderForm(<ListItemForm kind="wish" mode="edit" scope="individual" item={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findAllByText("Este item não existe mais.")).not.toHaveLength(0);
    expect(refresh).toHaveBeenCalled();
  });
});

describe("ListItemForm por tipo (feature 023)", () => {
  const renderKind = (kind: "pending" | "wish" | "goal") =>
    renderWithI18n(
      <ToastProvider>
        <ListItemForm mode="create" kind={kind} scope="individual" categories={[]} />
      </ToastProvider>,
    );

  it("meta: sem link, 'Valor total' e categoria opcional começando em Sem categoria", () => {
    renderKind("goal");
    expect(screen.queryByLabelText("Link (opcional)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Valor total (R$)")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Categoria (opcional)" })).toHaveTextContent("Sem categoria");
    expect(screen.getByLabelText("Nome")).toHaveAttribute("placeholder", "Ex.: Apartamento");
  });

  it.each([
    ["pending", "Ex.: Conserto do carro", "Ex.: mecanica.com"],
    ["wish", "Ex.: Camisa nova", "Ex.: loja.com/camisa"],
  ] as const)("%s: placeholders próprios", (kind, name, url) => {
    renderKind(kind);
    expect(screen.getByLabelText("Nome")).toHaveAttribute("placeholder", name);
    expect(screen.getByLabelText("Link (opcional)")).toHaveAttribute("placeholder", url);
  });
});
