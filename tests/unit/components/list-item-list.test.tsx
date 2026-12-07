import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/features/lists/actions", () => ({
  createListItem: vi.fn(),
  updateListItem: vi.fn(),
  deleteListItem: vi.fn(),
}));

import { ListItemList } from "@/features/lists/components/list-item-list";
import type { ListItem } from "@/features/lists/queries";
import { renderWithI18n, resolveServer } from "../../setup/i18n";

// Linhas da lista de desejos (feature 021, T015: FR-009, FR-010 e FR-033)

const WITH_LINK: ListItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Camisa listrada",
  amountCents: 12000,
  kind: "wish",
  url: "https://loja.exemplo/camisa",
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: true,
};
const WITHOUT_LINK: ListItem = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Tênis de corrida",
  amountCents: 45000,
  kind: "wish",
  url: null,
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: false,
};

async function renderList(items: ListItem[], scope: "individual" | "couple" = "individual") {
  return renderWithI18n(await resolveServer(<ListItemList kind="wish" scope={scope} items={items} categories={[]} />));
}

describe("ListItemList", () => {
  it("com link, o nome abre o endereço em nova aba, sem mostrar o endereço", async () => {
    await renderList([WITH_LINK]);
    const link = screen.getByRole("link", { name: /Camisa listrada/ });
    expect(link).toHaveAttribute("href", "https://loja.exemplo/camisa");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(link).getByText("(abre em nova aba)")).toHaveClass("sr-only");
    // Sem sublinhado; o ícone de link continua (feature 022, FR-026)
    expect(link).not.toHaveClass("underline");
    expect(link.querySelector("svg.lucide-external-link")).not.toBeNull();
    expect(screen.queryByText(/loja\.exemplo/)).not.toBeInTheDocument();
  });

  it("sem link, o nome é texto simples", async () => {
    await renderList([WITHOUT_LINK]);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Tênis de corrida")).toBeInTheDocument();
  });

  it("mostra o valor formatado", async () => {
    await renderList([WITHOUT_LINK]);
    expect(screen.getByText(/R\$\s450,00/)).toBeInTheDocument();
  });

  it("o selo do mês aparece só no desejo planejado", async () => {
    await renderList([WITH_LINK, WITHOUT_LINK]);
    const [planned, notPlanned] = screen.getAllByRole("listitem");
    expect(within(planned).getByText("No planejamento deste mês")).toBeInTheDocument();
    expect(within(notPlanned).queryByText("No planejamento deste mês")).not.toBeInTheDocument();
  });

  it("cada linha tem os botões de editar e excluir", async () => {
    await renderList([WITHOUT_LINK]);
    expect(screen.getByRole("button", { name: "Editar Tênis de corrida" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apagar Tênis de corrida" })).toBeInTheDocument();
  });

  it("cada linha começa com o ícone da categoria, com o nome no tooltip (feature 022, FR-023)", async () => {
    await renderList([WITHOUT_LINK]);
    const item = screen.getByRole("listitem");
    const icon = within(item).getByRole("button", { name: "Vestuário" });
    expect(item.firstElementChild).toBe(icon);
  });

  it("lista vazia mostra a mensagem da aba", async () => {
    await renderList([], "individual");
    expect(screen.getByText("Sua lista de desejos está vazia.")).toBeInTheDocument();
  });

  it("lista vazia do casal mostra a mensagem do casal", async () => {
    await renderList([], "couple");
    expect(screen.getByText("A lista de desejos do casal está vazia.")).toBeInTheDocument();
  });
});
