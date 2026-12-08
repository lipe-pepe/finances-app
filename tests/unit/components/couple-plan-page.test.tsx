import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", async () =>
  (await import("../../setup/search-params")).navigationMock({
    useRouter: () => ({ push, refresh: vi.fn() }),
  }),
);
const createCouplePlannedItem = vi.fn();
const updateCouplePlannedItem = vi.fn();
const deleteCouplePlannedItem = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  createCouplePlannedItem: (...args: unknown[]) => createCouplePlannedItem(...args),
  updateCouplePlannedItem: (...args: unknown[]) => updateCouplePlannedItem(...args),
  deleteCouplePlannedItem: (...args: unknown[]) => deleteCouplePlannedItem(...args),
}));

const addListItemToPlanning = vi.fn();
vi.mock("@/features/lists/actions", () => ({
  addListItemToPlanning: (...args: unknown[]) => addListItemToPlanning(...args),
}));

import { ToastProvider } from "@/components/toast";
import type { ListItem } from "@/features/lists/queries";
import { CouplePlanTabs } from "@/features/couple-planning/components/couple-plan-page/couple-plan-tabs";
import { parseCouplePlanTab } from "@/lib/couple-plan-tab";
import type { CouplePlanPageData } from "@/features/couple-planning/queries";
import { setTestUrl } from "../../setup/search-params";

// Página livre do casal (feature 015, US6, FR-015c a FR-015e)

const HOUSING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const DATA: CouplePlanPageData = {
  month: "2026-11-01",
  essentials: [
    { id: "e1", name: "Aluguel", amountCents: 250_000, categoryId: HOUSING, categoryName: "Moradia" },
  ],
  free: [{ id: "f1", name: "Cinema", amountCents: 20_000, categoryId: HOUSING, categoryName: "Moradia" }],
  goals: [{ id: "g1", name: "Viagem", amountCents: 100_000, categoryId: null, categoryName: null }],
  essentialsCents: 250_000,
  freeCents: 20_000,
  goalsCents: 100_000,
  categories: [{ id: HOUSING, name: "Moradia" }],
  split: {
    people: [
      { userId: "u1", firstName: "Ana", color: "red", isMe: true, percent: 60, presentCents: 162_000, futureCents: 60_000 },
      { userId: "u2", firstName: "Bruno", color: "blue", isMe: false, percent: 40, presentCents: 108_000, futureCents: 40_000 },
    ],
  },
};

/** O grupo inteiro (título, formulário, lista e total) pelo título; o título fica numa linha com o seletor de desejos (feature 022). */
function groupOf(title: string): HTMLElement {
  return screen.getByRole("heading", { name: title, level: 4 }).closest("[aria-busy]") as HTMLElement;
}

function renderTabs(initialTab: "present" | "future" = "present") {
  setTestUrl(`/pt-BR/planning?view=couple&tab=${initialTab}`);
  return renderWithI18n(<CouplePlanTabs data={DATA} />);
}

// Cada teste começa no Momento Presente (a parte vem do endereço, feature 024)
beforeEach(() => setTestUrl("/pt-BR/planning?view=couple"));

describe("CouplePlanTabs", () => {
  beforeEach(() => {
    push.mockClear();
    createCouplePlannedItem.mockReset().mockResolvedValue({ ok: true, data: { id: "novo" } });
    updateCouplePlannedItem.mockReset().mockResolvedValue({ ok: true, data: { id: "e1" } });
    deleteCouplePlannedItem.mockReset().mockResolvedValue({ ok: true, data: undefined });
  });

  it("tem só as abas Momento Presente e Momento Futuro, sem Receita", () => {
    renderTabs();
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(2);
    expect(tabs[0]).toHaveTextContent("Momento Presente");
    expect(tabs[1]).toHaveTextContent("Momento Futuro");
    expect(screen.queryByRole("tab", { name: "Receita" })).not.toBeInTheDocument();
  });

  it("os cartões mostram o total de cada momento", () => {
    renderTabs();
    expect(screen.getByRole("tab", { name: "Momento Presente" })).toHaveAccessibleDescription(/R\$ 2\.700,00/);
    expect(screen.getByRole("tab", { name: "Momento Futuro" })).toHaveAccessibleDescription(/R\$ 1\.000,00/);
  });

  it("o Momento Presente tem os grupos Gastos essenciais e Gastos livres com lista e total", () => {
    renderTabs();
    expect(screen.getByRole("heading", { name: "Gastos essenciais", level: 4 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gastos livres", level: 4 })).toBeInTheDocument();
    expect(screen.getByText("Aluguel")).toBeInTheDocument();
    expect(screen.getByText("Total dos gastos essenciais").nextElementSibling).toHaveTextContent("R$ 2.500,00");
    expect(screen.getByText("Total dos gastos livres").nextElementSibling).toHaveTextContent("R$ 200,00");
  });

  it("no fim de cada aba mostra a parte de cada pessoa (feature 017, FR-002 a FR-005)", async () => {
    renderTabs();
    const present = screen.getByRole("list", { name: "Divisão entre o casal" });
    const rows = within(present).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Ana");
    expect(rows[0]).toHaveTextContent("R$ 1.620,00");
    expect(rows[0]).toHaveTextContent("60%");
    expect(rows[1]).toHaveTextContent("Bruno");
    expect(rows[1]).toHaveTextContent("R$ 1.080,00");
    expect(rows[1]).toHaveTextContent("40%");

    await userEvent.click(screen.getByRole("tab", { name: "Momento Futuro" }));
    const future = await screen.findByRole("list", { name: "Divisão entre o casal" });
    const futureRows = within(future).getAllByRole("listitem");
    expect(futureRows[0]).toHaveTextContent("R$ 600,00");
    expect(futureRows[1]).toHaveTextContent("R$ 400,00");
  });

  it("trocar de aba mostra as Metas", async () => {
    renderTabs();
    await userEvent.click(screen.getByRole("tab", { name: "Momento Futuro" }));
    expect(await screen.findByRole("heading", { name: "Metas", level: 4 })).toBeInTheDocument();
    expect(screen.getByText("Viagem")).toBeInTheDocument();
  });

  it("trocar de aba atualiza o endereço sem recarregar (FR-004)", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    renderTabs();
    await userEvent.click(screen.getByRole("tab", { name: "Momento Futuro" }));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/planning?view=couple&tab=future");
    await userEvent.click(screen.getByRole("tab", { name: "Momento Presente" }));
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/planning?view=couple&tab=present");
    replaceState.mockRestore();
  });

  it("adicionar um gasto chama createCouplePlannedItem com o grupo e a categoria", async () => {
    const user = userEvent.setup();
    renderTabs();
    const group = groupOf("Gastos essenciais");
    await user.type(within(group).getByLabelText("Nome do gasto"), "Condomínio");
    await user.type(within(group).getByLabelText(/Valor/), "300");
    await user.click(within(group).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Moradia" }));
    await user.click(within(group).getByRole("button", { name: "Adicionar" }));
    await waitFor(() =>
      expect(createCouplePlannedItem).toHaveBeenCalledWith({
        month: "2026-11-01",
        group: "essentials",
        name: "Condomínio",
        amountCents: 30_000,
        categoryId: HOUSING,
      }),
    );
  });

  it("editar nome e valor chama updateCouplePlannedItem com o id do item", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: "Editar Aluguel" }));
    const row = screen.getByRole("group", { name: "Editar Aluguel" });
    const name = within(row).getByLabelText("Nome");
    await user.clear(name);
    await user.type(name, "Aluguel novo");
    const amount = within(row).getByLabelText(/Valor/);
    await user.clear(amount);
    await user.type(amount, "2600");
    await user.click(within(row).getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(updateCouplePlannedItem).toHaveBeenCalledWith({
        month: "2026-11-01",
        group: "essentials",
        id: "e1",
        name: "Aluguel novo",
        amountCents: 260_000,
      }),
    );
  });

  it("apagar pede confirmação e chama deleteCouplePlannedItem", async () => {
    const user = userEvent.setup();
    renderTabs();
    await user.click(screen.getByRole("button", { name: "Apagar Aluguel" }));
    expect(deleteCouplePlannedItem).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Apagar" }));
    await waitFor(() =>
      expect(deleteCouplePlannedItem).toHaveBeenCalledWith({ month: "2026-11-01", group: "essentials", id: "e1" }),
    );
  });

  it("mostra o erro quando salvar falha e não deixa a tela em carregamento", async () => {
    createCouplePlannedItem.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } });
    const user = userEvent.setup();
    renderTabs("future");
    const group = groupOf("Metas");
    await user.type(within(group).getByLabelText("Nome da meta"), "Carro");
    await user.type(within(group).getByLabelText(/Valor/), "1000");
    await user.click(within(group).getByRole("button", { name: "Adicionar" }));
    expect(await within(group.parentElement as HTMLElement).findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir a operação.",
    );
    expect(group).toHaveAttribute("aria-busy", "false");
  });
});

describe("parseCouplePlanTab", () => {
  it("só future abre o Momento Futuro; o resto abre o Presente", () => {
    expect(parseCouplePlanTab("future")).toBe("future");
    expect(parseCouplePlanTab("income")).toBe("present");
    expect(parseCouplePlanTab(undefined)).toBe("present");
    expect(parseCouplePlanTab(["future"])).toBe("present");
  });
});

describe("CouplePlanTabs com a lista de desejos (feature 021, T048)", () => {
  const SOFA: ListItem = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Sofá",
    amountCents: 100_000,
    kind: "wish",
    url: null,
    categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    categoryName: "Vestuário",
    plannedThisMonth: false,
  };

  beforeEach(() => {
    addListItemToPlanning.mockReset().mockResolvedValue({ ok: true, data: { id: "novo" } });
  });

  function renderWithWishes() {
    return renderWithI18n(
      <ToastProvider>
        <CouplePlanTabs data={DATA} listItems={{ pending: [], wish: [SOFA], goal: [] }} />
      </ToastProvider>,
    );
  }


  it("o seletor aparece só no grupo Gastos livres", () => {
    renderWithWishes();
    const trigger = { name: "Adicionar da lista de desejos" };
    expect(within(groupOf("Gastos livres")).getByRole("button", trigger)).toBeInTheDocument();
    expect(within(groupOf("Gastos essenciais")).queryByRole("button", trigger)).not.toBeInTheDocument();
  });

  it("sem a prop wishes, não há seletor", () => {
    renderWithI18n(<CouplePlanTabs data={DATA} />);
    expect(screen.queryByRole("button", { name: "Adicionar da lista de desejos" })).not.toBeInTheDocument();
  });

  it("escolher um desejo chama addListItemToPlanning com scope couple e o mês", async () => {
    const user = userEvent.setup();
    renderWithWishes();
    await user.click(
      within(groupOf("Gastos livres")).getByRole("button", { name: "Adicionar da lista de desejos" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: /Sofá/ }));
    await waitFor(() =>
      expect(addListItemToPlanning).toHaveBeenCalledWith({
        scope: "couple",
        listItemId: SOFA.id,
        month: "2026-11-01",
      }),
    );
    expect(await screen.findByText("Desejo adicionado aos gastos livres.")).toBeInTheDocument();
  });

  it("LIST_ITEM_ALREADY_PLANNED mostra a mensagem própria", async () => {
    addListItemToPlanning.mockResolvedValue({ ok: false, error: { code: "LIST_ITEM_ALREADY_PLANNED" } });
    const user = userEvent.setup();
    renderWithWishes();
    await user.click(
      within(groupOf("Gastos livres")).getByRole("button", { name: "Adicionar da lista de desejos" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: /Sofá/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este item já está no planejamento deste mês.",
    );
  });
});

describe("CouplePlanTabs: um seletor por tipo, com os itens do casal (feature 023)", () => {
  const item = (kind: "pending" | "wish", name: string): ListItem => ({
    id: name,
    kind,
    name,
    amountCents: 1000,
    url: null,
    categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    categoryName: "Vestuário",
    plannedThisMonth: false,
  });

  it.each([
    ["Adicionar da lista de pendências", /Conserto/, /Sofá/],
    ["Adicionar da lista de desejos", /Sofá/, /Conserto/],
  ])("%s", async (trigger, shown, hidden) => {
    const user = userEvent.setup();
    renderWithI18n(
      <ToastProvider>
        <CouplePlanTabs
          data={DATA}
          listItems={{ pending: [item("pending", "Conserto")], wish: [item("wish", "Sofá")], goal: [] }}
        />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: trigger }));
    expect(await screen.findByRole("menuitem", { name: shown })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: hidden })).not.toBeInTheDocument();
  });
});
