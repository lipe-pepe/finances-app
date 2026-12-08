import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const saveCouplePlannedExpenses = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  saveCouplePlannedExpenses: (...args: unknown[]) => saveCouplePlannedExpenses(...args),
}));

import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import type { CoupleExpensesLists } from "@/features/couple-planning/queries";
import type { ListItem } from "@/features/lists/queries";

// Etapa Gastos planejados do planejamento do casal (feature 012, US2)

const HOUSING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const LEISURE = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CATEGORIES = [
  { id: HOUSING, name: "Moradia" },
  { id: LEISURE, name: "Lazer" },
];
const EMPTY: CoupleExpensesLists = { essentials: [], free: [], goals: [] };

function renderStep(initial: CoupleExpensesLists = EMPTY, locale?: "pt-BR" | "en-US") {
  return renderWithI18n(
    <ExpensesStep
      month="2026-12-01"
      initial={initial}
      categories={CATEGORIES}
      onSave={(input) => saveCouplePlannedExpenses(input)}
    />,
    { locale },
  );
}

/** Bloco de um grupo, achado pelo título (h4). */
function groupOf(title: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: title, level: 4 });
  // O título fica numa linha com o seletor de desejos (feature 022); o grupo é o pai dessa linha
  return heading.parentElement?.parentElement as HTMLElement;
}

async function addItem(
  user: ReturnType<typeof userEvent.setup>,
  group: HTMLElement,
  nameLabel: string,
  name: string,
  amount: string,
  category?: string,
) {
  await user.type(within(group).getByLabelText(nameLabel), name);
  await user.type(within(group).getByLabelText(/Valor/), amount);
  if (category) {
    await user.click(within(group).getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: category }));
  }
  await user.click(within(group).getByRole("button", { name: "Adicionar" }));
}

describe("ExpensesStep", () => {
  beforeEach(() => {
    push.mockClear();
    saveCouplePlannedExpenses.mockReset();
  });

  it("mostra os cards Momento Presente (essenciais e livres) e Momento Futuro (metas)", () => {
    renderStep();
    expect(screen.getByText("Registre os gastos planejados do casal para dezembro.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Momento Presente", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Momento Futuro", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gastos essenciais", level: 4 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gastos livres", level: 4 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Metas", level: 4 })).toBeInTheDocument();
    // Frases de lista vazia
    expect(screen.getByText("Nenhum gasto essencial registrado.")).toBeInTheDocument();
    expect(screen.getByText("Nenhum gasto livre registrado.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma meta registrada.")).toBeInTheDocument();
  });

  it("não tem os botões Pendências, Lista de desejos nem Metas do casal (FR-019)", () => {
    renderStep();
    for (const name of [/Pendências/, /Lista de desejos/, /Metas do casal/]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("os pontos de cor dos grupos usam os tokens de cada um", () => {
    renderStep();
    const dot = (title: string) => groupOf(title).querySelector("span[aria-hidden='true']");
    expect(dot("Gastos essenciais")).toHaveClass("bg-part-essentials");
    expect(dot("Gastos livres")).toHaveClass("bg-part-free");
    expect(dot("Metas")).toHaveClass("bg-future");
  });

  it("adiciona itens com categoria, atualiza os totais por grupo e não chama o servidor", async () => {
    const user = userEvent.setup();
    renderStep();
    await addItem(user, groupOf("Gastos essenciais"), "Nome do gasto", "Aluguel", "2500", "Moradia");
    await addItem(user, groupOf("Gastos livres"), "Nome do gasto", "Cinema", "200", "Lazer");
    await addItem(user, groupOf("Metas"), "Nome da meta", "Viagem", "1000");

    expect(await within(groupOf("Gastos essenciais")).findByText("Aluguel")).toBeInTheDocument();
    expect(within(groupOf("Gastos essenciais")).getByText("Total dos gastos essenciais").nextSibling).toHaveTextContent(
      "R$ 2.500,00",
    );
    expect(within(groupOf("Gastos livres")).getByText("Total dos gastos livres").nextSibling).toHaveTextContent(
      "R$ 200,00",
    );
    expect(within(groupOf("Metas")).getByText("Total das metas").nextSibling).toHaveTextContent("R$ 1.000,00");
    expect(saveCouplePlannedExpenses).not.toHaveBeenCalled();
  });

  it("meta sem categoria usa o rótulo 'Sem categoria'; gasto exige categoria", async () => {
    const user = userEvent.setup();
    renderStep();
    await addItem(user, groupOf("Metas"), "Nome da meta", "Viagem", "1000");
    // A categoria aparece só no ícone com tooltip (feature 022, FR-015)
    expect(await within(groupOf("Metas")).findByRole("button", { name: "Sem categoria" })).toBeInTheDocument();

    const essentials = groupOf("Gastos essenciais");
    await user.type(within(essentials).getByLabelText("Nome do gasto"), "Luz");
    await user.type(within(essentials).getByLabelText(/Valor/), "300");
    await user.click(within(essentials).getByRole("button", { name: "Adicionar" }));
    expect(await within(essentials).findByText("Selecione uma categoria.")).toBeInTheDocument();
    expect(within(essentials).queryByText("Luz", { selector: "span" })).not.toBeInTheDocument();
  });

  it("edita só nome e valor (a categoria não muda) e apaga", async () => {
    const user = userEvent.setup();
    renderStep({
      ...EMPTY,
      essentials: [{ name: "Aluguel", amountCents: 250_000, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }],
    });
    await user.click(screen.getByRole("button", { name: "Editar Aluguel" }));
    const edit = screen.getByRole("group", { name: "Editar Aluguel" });
    expect(within(edit).queryByRole("combobox")).not.toBeInTheDocument();
    const name = within(edit).getByLabelText("Nome");
    await user.clear(name);
    await user.type(name, "Aluguel do apê");
    await user.click(within(edit).getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Aluguel do apê")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Moradia" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apagar Aluguel do apê" }));
    expect(screen.queryByText("Aluguel do apê")).not.toBeInTheDocument();
  });

  it("Salvar com tudo vazio chama a action e abre a Revisão", async () => {
    const user = userEvent.setup();
    saveCouplePlannedExpenses.mockResolvedValue({ ok: true, data: { month: "2026-12-01" } });
    renderStep();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/couple-planning/review"));
    expect(saveCouplePlannedExpenses).toHaveBeenCalledWith({
      month: "2026-12-01",
      essentials: [],
      free: [],
      goals: [],
    });
  });

  it("Salvar envia nome, valor e categoria de cada item (sem o nome da categoria)", async () => {
    const user = userEvent.setup();
    saveCouplePlannedExpenses.mockResolvedValue({ ok: true, data: { month: "2026-12-01" } });
    renderStep();
    await addItem(user, groupOf("Gastos essenciais"), "Nome do gasto", "Aluguel", "2500", "Moradia");
    await addItem(user, groupOf("Metas"), "Nome da meta", "Viagem", "1000");
    await user.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(saveCouplePlannedExpenses).toHaveBeenCalledTimes(1));
    expect(saveCouplePlannedExpenses).toHaveBeenCalledWith({
      month: "2026-12-01",
      essentials: [{ name: "Aluguel", amountCents: 250_000, categoryId: HOUSING, listItemId: null }],
      free: [],
      goals: [
        { name: "Viagem", amountCents: 100_000, categoryId: null, listItemId: null, listItemTotalCents: null },
      ],
    });
  });

  it("falha mantém os dados na tela e mostra o erro", async () => {
    const user = userEvent.setup();
    saveCouplePlannedExpenses.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderStep();
    await addItem(user, groupOf("Metas"), "Nome da meta", "Viagem", "1000");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
    expect(screen.getByText("Viagem")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("funciona em en-US", () => {
    renderStep(EMPTY, "en-US");
    expect(screen.getByText("Record the couple's planned expenses for December.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Present Moment", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Essential expenses", level: 4 })).toBeInTheDocument();
  });

  it("no fluxo do casal, ALREADY_CONFIRMED leva à página livre do casal (feature 015)", async () => {
    saveCouplePlannedExpenses.mockResolvedValue({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
    renderStep();
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/planning?view=couple"));
  });

  describe("com as props do fluxo individual (feature 015)", () => {
    const saveOther = vi.fn();

    function renderPersonal() {
      return renderWithI18n(
        <ExpensesStep
          month="2026-12-01"
          initial={EMPTY}
          categories={CATEGORIES}
          onSave={(input) => saveOther(input)}
          subtitleKey="personalPlanning.expenses.subtitle"
          stepPaths={{
            income: "/personal-planning/income",
            expenses: "/personal-planning/expenses",
            review: "/personal-planning/review",
          }}
          errorRedirects={{ ALREADY_CONFIRMED: "/planning", HAS_COUPLE: "/couple-planning" }}
        />,
      );
    }

    beforeEach(() => saveOther.mockReset());

    it("mostra o subtítulo individual e chama a action recebida, indo à Revisão individual", async () => {
      saveOther.mockResolvedValue({ ok: true, data: { month: "2026-12-01" } });
      renderPersonal();
      expect(screen.getByText("Registre os seus gastos planejados para dezembro.")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/personal-planning/review"));
      expect(saveOther).toHaveBeenCalledWith({ month: "2026-12-01", essentials: [], free: [], goals: [] });
      expect(saveCouplePlannedExpenses).not.toHaveBeenCalled();
    });

    it("HAS_COUPLE leva ao fluxo do casal e ALREADY_CONFIRMED à página Planejamento", async () => {
      saveOther.mockResolvedValueOnce({ ok: false, error: { code: "HAS_COUPLE" } });
      renderPersonal();
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/couple-planning"));
    });

    it("ALREADY_CONFIRMED leva à página Planejamento", async () => {
      saveOther.mockResolvedValueOnce({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
      renderPersonal();
      await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR/planning"));
    });
  });
});

describe("ExpensesStep com a lista de desejos (feature 021, T031)", () => {
  const OTHER = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const CATEGORIES_WITH_OTHER = [...CATEGORIES, { id: OTHER, name: "Outros" }];
  const SHIRT: ListItem = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Camisa",
    amountCents: 12_000,
    kind: "wish",
    url: null,
    categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    categoryName: "Vestuário",
    plannedThisMonth: false,
  };

  beforeEach(() => {
    push.mockClear();
    refresh.mockClear();
    saveCouplePlannedExpenses.mockReset();
  });

  function renderWithWishes() {
    return renderWithI18n(
      <ExpensesStep
        month="2026-12-01"
        initial={EMPTY}
        categories={CATEGORIES_WITH_OTHER}
        onSave={(input) => saveCouplePlannedExpenses(input)}
        listItems={{ scope: "couple", items: { pending: [], wish: [SHIRT], goal: [] } }}
      />,
    );
  }

  async function pickShirt(user: ReturnType<typeof userEvent.setup>) {
    await user.click(
      within(groupOf("Gastos livres")).getByRole("button", { name: "Adicionar da lista de desejos" }),
    );
    await user.click(await screen.findByRole("menuitem", { name: /Camisa/ }));
  }

  it("o seletor aparece só no grupo Gastos livres", () => {
    renderWithWishes();
    const trigger = { name: "Adicionar da lista de desejos" };
    expect(within(groupOf("Gastos livres")).getByRole("button", trigger)).toBeInTheDocument();
    expect(within(groupOf("Gastos essenciais")).queryByRole("button", trigger)).not.toBeInTheDocument();
    expect(within(groupOf("Metas")).queryByRole("button", trigger)).not.toBeInTheDocument();
  });

  it("o seletor fica na linha do título Gastos livres (feature 022, FR-017)", () => {
    renderWithWishes();
    const header = screen.getByRole("heading", { name: "Gastos livres", level: 4 }).parentElement as HTMLElement;
    expect(header).toHaveClass("justify-between");
    expect(within(header).getByRole("button", { name: "Adicionar da lista de desejos" })).toBeInTheDocument();
  });

  it("sem a prop wishes, não há seletor", () => {
    renderStep();
    expect(screen.queryByRole("button", { name: "Adicionar da lista de desejos" })).not.toBeInTheDocument();
  });

  it("escolher um desejo acrescenta o item com nome, valor e a categoria do desejo (feature 022, FR-024)", async () => {
    const user = userEvent.setup();
    renderWithWishes();
    await pickShirt(user);
    const free = groupOf("Gastos livres");
    expect(within(free).getByText("Camisa")).toBeInTheDocument();
    expect(within(free).getByRole("button", { name: "Vestuário" })).toBeInTheDocument();
    expect(within(free).getAllByText(/R\$\s120,00/).length).toBeGreaterThan(0);
  });

  it("o desejo fica desabilitado enquanto está no rascunho e volta ao remover o item", async () => {
    const user = userEvent.setup();
    renderWithWishes();
    await pickShirt(user);
    const free = groupOf("Gastos livres");
    await user.click(within(free).getByRole("button", { name: "Adicionar da lista de desejos" }));
    expect(await screen.findByRole("menuitem", { name: /Camisa/ })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Escape}");
    await user.click(within(free).getByRole("button", { name: /Apagar Camisa/ }));
    await user.click(within(free).getByRole("button", { name: "Adicionar da lista de desejos" }));
    expect(await screen.findByRole("menuitem", { name: /Camisa/ })).not.toHaveAttribute("aria-disabled");
  });

  it("escolher um desejo deixa o formulário com alterações não salvas", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const user = userEvent.setup();
    renderWithWishes();
    expect(add.mock.calls.filter(([type]) => type === "beforeunload")).toHaveLength(0);
    await pickShirt(user);
    await waitFor(() =>
      expect(add.mock.calls.filter(([type]) => type === "beforeunload").length).toBeGreaterThan(0),
    );
    add.mockRestore();
  });

  it("Salvar envia o listItemId do item escolhido; os digitados vão sem origem", async () => {
    const user = userEvent.setup();
    saveCouplePlannedExpenses.mockResolvedValue({ ok: true, data: { month: "2026-12-01" } });
    renderWithWishes();
    await addItem(user, groupOf("Gastos essenciais"), "Nome do gasto", "Aluguel", "2500", "Moradia");
    await pickShirt(user);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(saveCouplePlannedExpenses).toHaveBeenCalledTimes(1));
    expect(saveCouplePlannedExpenses).toHaveBeenCalledWith({
      month: "2026-12-01",
      essentials: [{ name: "Aluguel", amountCents: 250_000, categoryId: HOUSING, listItemId: null }],
      free: [{ name: "Camisa", amountCents: 12_000, categoryId: SHIRT.categoryId, listItemId: SHIRT.id }],
      goals: [],
    });
  });

  it("LIST_ITEM_NOT_FOUND mostra o erro e atualiza a página", async () => {
    const user = userEvent.setup();
    saveCouplePlannedExpenses.mockResolvedValue({ ok: false, error: { code: "LIST_ITEM_NOT_FOUND" } });
    renderWithWishes();
    await pickShirt(user);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Um item da lista não existe mais. A lista foi atualizada.",
    );
    expect(refresh).toHaveBeenCalled();
  });
});

