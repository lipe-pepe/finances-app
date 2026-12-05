import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createWish = vi.fn();
const updateWish = vi.fn();
const push = vi.fn();
const refresh = vi.fn();
vi.mock("@/features/wishlist/actions", () => ({
  createWish: (...args: unknown[]) => createWish(...args),
  updateWish: (...args: unknown[]) => updateWish(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

import { ToastProvider } from "@/components/toast";
import { WishForm } from "@/features/wishlist/components/wish-form";
import type { WishItem } from "@/features/wishlist/queries";
import { renderWithI18n } from "../../setup/i18n";

// Formulário de desejo (feature 021, T016; categoria obrigatória na feature 022, FR-022)

const CLOTHING = { id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", name: "Vestuário" };
const HOUSING = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" };
const CATEGORIES = [HOUSING, CLOTHING];

const WISH: WishItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Camisa",
  amountCents: 12000,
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
    await userEvent.clear(screen.getByLabelText("Nome do desejo"));
    if (name) await userEvent.type(screen.getByLabelText("Nome do desejo"), name);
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

describe("WishForm", () => {
  beforeEach(() => {
    createWish.mockReset();
    updateWish.mockReset();
    push.mockReset();
    refresh.mockReset();
  });

  it("não mostra mais o texto de ajuda do link (feature 022, FR-027)", () => {
    renderForm(<WishForm mode="create" scope="individual" categories={CATEGORIES} />);
    expect(screen.queryByText(/o link abre em uma nova aba/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Link (opcional)")).not.toHaveAttribute("aria-describedby");
  });

  it("sem categoria mostra o erro e não chama a action (feature 022, FR-022)", async () => {
    renderForm(<WishForm mode="create" scope="individual" categories={CATEGORIES} />);
    await fill({ name: "Camisa", amount: "120,00" });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(await screen.findByText("Selecione uma categoria.")).toBeInTheDocument();
    expect(createWish).not.toHaveBeenCalled();
  });

  it("cria com escopo, nome, valor, categoria, link e idioma; mostra o toast e limpa o formulário", async () => {
    createWish.mockResolvedValue({ ok: true, data: { id: "1" } });
    renderForm(<WishForm mode="create" scope="couple" categories={CATEGORIES} />);
    await fill({ name: "Sofá", amount: "1.200,00", url: "loja.com/sofa" });
    await chooseCategory("Moradia");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(createWish).toHaveBeenCalledWith({
      scope: "couple",
      name: "Sofá",
      amount: "1.200,00",
      categoryId: HOUSING.id,
      url: "loja.com/sofa",
      locale: "pt-BR",
    });
    expect(await screen.findByText("Desejo adicionado.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Nome do desejo")).toHaveValue(""));
  });

  it("mostra os erros de campo: nome vazio, valor zero e link inválido", async () => {
    renderForm(<WishForm mode="create" scope="individual" categories={CATEGORIES} />);
    await fill({ amount: "0", url: "javascript:alert(1)" });
    await userEvent.click(screen.getByRole("button", { name: "Adicionar desejo" }));
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("O valor deve ser maior que zero.")).toBeInTheDocument();
    expect(
      screen.getByText("Informe um link que comece com http:// ou https://."),
    ).toBeInTheDocument();
    expect(createWish).not.toHaveBeenCalled();
  });

  it("o modo editar abre preenchido e Cancelar não chama a action", async () => {
    renderForm(<WishForm mode="edit" scope="individual" wish={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    expect(screen.getByLabelText("Nome do desejo")).toHaveValue("Camisa");
    expect(screen.getByLabelText("Valor (R$)")).toHaveValue("120,00");
    expect(screen.getByLabelText("Link (opcional)")).toHaveValue("https://loja.com/camisa");
    // A categoria atual vem selecionada
    expect(screen.getByRole("combobox", { name: "Categoria" })).toHaveTextContent("Vestuário");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(updateWish).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Editar Camisa" })).toBeInTheDocument();
  });

  it("salvar a edição chama updateWish com o id", async () => {
    updateWish.mockResolvedValue({ ok: true, data: { id: WISH.id } });
    renderForm(<WishForm mode="edit" scope="individual" wish={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    await fill({ name: "Camisa azul" });
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(updateWish).toHaveBeenCalledWith({
      scope: "individual",
      id: WISH.id,
      name: "Camisa azul",
      amount: "120,00",
      categoryId: CLOTHING.id,
      url: "https://loja.com/camisa",
      locale: "pt-BR",
    });
    expect(await screen.findByText("Desejo atualizado.")).toBeInTheDocument();
  });

  it("NOT_FOUND mostra 'Este desejo não existe mais' e atualiza a página", async () => {
    updateWish.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } });
    renderForm(<WishForm mode="edit" scope="individual" wish={WISH} categories={CATEGORIES} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar Camisa" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findAllByText("Este desejo não existe mais.")).not.toHaveLength(0);
    expect(refresh).toHaveBeenCalled();
  });
});
