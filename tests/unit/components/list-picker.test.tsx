import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { ListPicker } from "@/features/lists/components/list-picker";
import type { ListItem } from "@/features/lists/queries";
import { renderWithI18n } from "../../setup/i18n";

// Seletor "Adicionar da lista de desejos" (feature 021, T026: FR-021, FR-033 e FR-034)

const SHIRT: ListItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Camisa listrada",
  amountCents: 12000,
  kind: "wish",
  url: null,
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: false,
};
const SHOES: ListItem = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Tênis de corrida",
  amountCents: 45000,
  kind: "wish",
  url: null,
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: true,
};
const BAG: ListItem = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Mochila",
  amountCents: 30000,
  kind: "wish",
  url: null,
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: false,
};

async function open() {
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Adicionar da lista de desejos" });
  await user.click(trigger);
  return user;
}

describe("ListPicker", () => {
  it("o gatilho tem alvo de 44 px e abre o menu com nome e valor de cada desejo", async () => {
    renderWithI18n(<ListPicker kind="wish" scope="individual" items={[SHIRT, BAG]} onPick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Adicionar da lista de desejos" })).toHaveClass("min-h-11");
    await open();
    const items = await screen.findAllByRole("menuitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Camisa listrada");
    expect(items[0]).toHaveTextContent(/R\$\s120,00/);
    for (const item of items) expect(item).toHaveClass("min-h-11");
  });

  it("o gatilho é discreto: texto pequeno com ícone, sem fundo nem borda, claro no hover (feature 022, FR-017 e FR-018)", () => {
    renderWithI18n(<ListPicker kind="wish" scope="individual" items={[SHIRT]} onPick={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: "Adicionar da lista de desejos" });
    expect(trigger).toHaveClass("text-sm", "text-muted-foreground", "hover:text-foreground", "focus-visible:text-foreground");
    expect(trigger.className).not.toMatch(/(^|\s)(border|bg-)/);
    expect(trigger.querySelectorAll("svg")).toHaveLength(2);
  });

  it("escolher chama onPick com o desejo", async () => {
    const onPick = vi.fn();
    renderWithI18n(<ListPicker kind="wish" scope="individual" items={[SHIRT]} onPick={onPick} />);
    const user = await open();
    await user.click(await screen.findByRole("menuitem", { name: /Camisa listrada/ }));
    expect(onPick).toHaveBeenCalledWith(SHIRT);
  });

  it("o desejo já planejado ou no rascunho fica desabilitado, com o texto do selo", async () => {
    const onPick = vi.fn();
    renderWithI18n(
      <ListPicker kind="wish" scope="individual" items={[SHIRT, SHOES, BAG]} draftIds={[BAG.id]} onPick={onPick} />,
    );
    const user = await open();
    const shoes = await screen.findByRole("menuitem", { name: /Tênis de corrida/ });
    const bag = screen.getByRole("menuitem", { name: /Mochila/ });
    for (const item of [shoes, bag]) {
      expect(item).toHaveAttribute("aria-disabled", "true");
      expect(item).toHaveTextContent("No planejamento deste mês");
    }
    await user.click(shoes);
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByRole("menuitem", { name: /Camisa listrada/ })).not.toHaveAttribute("aria-disabled");
  });

  it("lista vazia mostra o texto e o link para a lista da aba", async () => {
    const { unmount } = renderWithI18n(<ListPicker kind="wish" scope="individual" items={[]} onPick={vi.fn()} />);
    await open();
    expect(await screen.findByText("Nenhum desejo na lista.")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Ir para Listas" })).toHaveAttribute(
      "href",
      "/pt-BR/lists?view=individual#wish",
    );
    unmount();
    renderWithI18n(<ListPicker kind="wish" scope="couple" items={[]} onPick={vi.fn()} />);
    await open();
    expect(await screen.findByRole("menuitem", { name: "Ir para Listas" })).toHaveAttribute(
      "href",
      "/pt-BR/lists?view=couple#wish",
    );
  });

  it("funciona pelo teclado: setas e Enter", async () => {
    const onPick = vi.fn();
    renderWithI18n(<ListPicker kind="wish" scope="individual" items={[SHIRT, BAG]} onPick={onPick} />);
    const user = userEvent.setup();
    screen.getByRole("button", { name: "Adicionar da lista de desejos" }).focus();
    await user.keyboard("{Enter}");
    await screen.findAllByRole("menuitem");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("enquanto grava, o gatilho fica desabilitado", () => {
    renderWithI18n(<ListPicker kind="wish" scope="individual" items={[SHIRT]} onPick={vi.fn()} pending />);
    expect(screen.getByRole("button", { name: "Adicionar da lista de desejos" })).toBeDisabled();
  });
});

describe("ListPicker por tipo (feature 023)", () => {
  it.each([
    ["pending", "Adicionar da lista de pendências"],
    ["wish", "Adicionar da lista de desejos"],
    ["goal", "Adicionar da lista de metas"],
  ] as const)("%s: texto do gatilho e o mesmo ícone de lista", (kind, name) => {
    renderWithI18n(<ListPicker kind={kind} scope="individual" items={[]} onPick={vi.fn()} />);
    const trigger = screen.getByRole("button", { name });
    expect(trigger.querySelector(".lucide-list")).not.toBeNull();
    expect(trigger.querySelector(".lucide-gift")).toBeNull();
  });

  it("o link de lista vazia leva à seção do tipo", async () => {
    const user = userEvent.setup();
    renderWithI18n(<ListPicker kind="pending" scope="couple" items={[]} onPick={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Adicionar da lista de pendências" }));
    expect(await screen.findByRole("menuitem", { name: "Ir para Listas" })).toHaveAttribute(
      "href",
      "/pt-BR/lists?view=couple#pending",
    );
  });
});
