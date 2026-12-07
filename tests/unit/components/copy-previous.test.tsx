import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
const saveCoupleIncomes = vi.fn();
const saveCouplePlannedExpenses = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  saveCoupleIncomes: (...args: unknown[]) => saveCoupleIncomes(...args),
  saveCouplePlannedExpenses: (...args: unknown[]) => saveCouplePlannedExpenses(...args),
}));

import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { IncomeStep } from "@/features/couple-planning/components/income-step";
import type { CoupleExpensesLists, CouplePlanningPerson } from "@/features/couple-planning/queries";

// "Copiar dados anteriores" do planejamento do casal (feature 012, US5): substitui a lista na tela

const HOUSING = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ANA: CouplePlanningPerson = {
  userId: "11111111-1111-4111-8111-111111111111",
  firstName: "Ana",
  initials: "A",
  avatarUrl: null,
  isMe: true,
  color: "orange",
  splitOrder: 1,
};
const BRUNO: CouplePlanningPerson = {
  userId: "22222222-2222-4222-8222-222222222222",
  firstName: "Bruno",
  initials: "B",
  avatarUrl: null,
  isMe: false,
  color: "cyan",
  splitOrder: 2,
};

function renderIncome(anaPrevious: { name: string; amountCents: number }[]) {
  return renderWithI18n(
    <IncomeStep
      month="2026-11-01"
      previousMonth="2026-10-01"
      people={[ANA, BRUNO]}
      initial={[
        { userId: ANA.userId, incomes: [{ name: "Atual A", amountCents: 100 }], previousIncomes: anaPrevious },
        { userId: BRUNO.userId, incomes: [{ name: "Atual B", amountCents: 200 }], previousIncomes: [] },
      ]}
    />,
  );
}

const EMPTY: CoupleExpensesLists = { essentials: [], free: [], goals: [] };
const PREVIOUS: CoupleExpensesLists = {
  essentials: [{ name: "Aluguel", amountCents: 250_000, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }],
  free: [{ name: "Cinema", amountCents: 20_000, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }],
  goals: [{ name: "Viagem", amountCents: 100_000, categoryId: null, categoryName: null, listItemId: null, listItemTotalCents: null }],
};

function renderExpenses(initial: CoupleExpensesLists, previous: CoupleExpensesLists) {
  return renderWithI18n(
    <ExpensesStep
      month="2026-11-01"
      previousMonth="2026-10-01"
      initial={initial}
      previous={previous}
      categories={[{ id: HOUSING, name: "Moradia" }]}
      onSave={async () => ({ ok: true, data: { month: "2026-11-01" } })}
    />,
  );
}

describe("Copiar dados anteriores", () => {
  beforeEach(() => {
    saveCoupleIncomes.mockReset();
    saveCouplePlannedExpenses.mockReset();
  });

  it("na Receita, troca a lista da pessoa pela renda dela no mês anterior (não soma)", async () => {
    const user = userEvent.setup();
    renderIncome([{ name: "Salário de outubro", amountCents: 800_000 }]);
    const ana = screen.getByRole("region", { name: "Ana" });
    expect(within(ana).getByText("Atual A")).toBeInTheDocument();

    await user.click(within(ana).getByRole("button", { name: "Copiar dados anteriores" }));
    expect(await within(ana).findByText("Salário de outubro")).toBeInTheDocument();
    expect(within(ana).queryByText("Atual A")).not.toBeInTheDocument();
    expect(within(ana).getByText("Receita total").nextSibling).toHaveTextContent("R$ 8.000,00");
    // A outra pessoa não muda
    expect(within(screen.getByRole("region", { name: "Bruno" })).getByText("Atual B")).toBeInTheDocument();
    expect(saveCoupleIncomes).not.toHaveBeenCalled();
  });

  it("na Receita, copiar marca a etapa como suja: o link abre o aviso de não salvos", async () => {
    const user = userEvent.setup();
    renderIncome([{ name: "Salário de outubro", amountCents: 800_000 }]);
    await user.click(
      within(screen.getByRole("region", { name: "Ana" })).getByRole("button", { name: "Copiar dados anteriores" }),
    );
    // O guard registra o beforeunload só quando a etapa está suja
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("sem renda no mês anterior, a lista não muda e aparece o aviso em role=status", async () => {
    const user = userEvent.setup();
    renderIncome([]);
    const ana = screen.getByRole("region", { name: "Ana" });
    await user.click(within(ana).getByRole("button", { name: "Copiar dados anteriores" }));
    expect(within(ana).getByRole("status")).toHaveTextContent("Não há dados de outubro para copiar.");
    expect(within(ana).getByText("Atual A")).toBeInTheDocument();
  });

  it("no Momento Presente, troca essenciais e livres", async () => {
    const user = userEvent.setup();
    renderExpenses(
      {
        essentials: [{ name: "Antigo essencial", amountCents: 1, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }],
        free: [{ name: "Antigo livre", amountCents: 1, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }],
        goals: [{ name: "Meta atual", amountCents: 1, categoryId: null, categoryName: null, listItemId: null, listItemTotalCents: null }],
      },
      PREVIOUS,
    );
    const present = screen.getByRole("heading", { name: "Momento Presente", level: 3 }).closest("section")!;
    await user.click(within(present).getByRole("button", { name: "Copiar dados anteriores" }));

    expect(await within(present).findByText("Aluguel")).toBeInTheDocument();
    expect(within(present).getByText("Cinema")).toBeInTheDocument();
    expect(within(present).queryByText("Antigo essencial")).not.toBeInTheDocument();
    expect(within(present).queryByText("Antigo livre")).not.toBeInTheDocument();
    // As metas não mudam ao copiar o Momento Presente
    expect(screen.getByText("Meta atual")).toBeInTheDocument();
    expect(saveCouplePlannedExpenses).not.toHaveBeenCalled();
  });

  it("no Momento Futuro, troca as metas", async () => {
    const user = userEvent.setup();
    renderExpenses(
      { ...EMPTY, goals: [{ name: "Meta atual", amountCents: 1, categoryId: null, categoryName: null, listItemId: null, listItemTotalCents: null }] },
      PREVIOUS,
    );
    const future = screen.getByRole("heading", { name: "Momento Futuro", level: 3 }).closest("section")!;
    await user.click(within(future).getByRole("button", { name: "Copiar dados anteriores" }));
    expect(await within(future).findByText("Viagem")).toBeInTheDocument();
    expect(within(future).queryByText("Meta atual")).not.toBeInTheDocument();
    expect(within(future).getByText("Total das metas").nextSibling).toHaveTextContent("R$ 1.000,00");
  });

  it("sem dados do mês anterior mostra o aviso e não muda as listas", async () => {
    const user = userEvent.setup();
    renderExpenses(
      { ...EMPTY, essentials: [{ name: "Luz", amountCents: 100, categoryId: HOUSING, categoryName: "Moradia", listItemId: null }] },
      EMPTY,
    );
    const present = screen.getByRole("heading", { name: "Momento Presente", level: 3 }).closest("section")!;
    await user.click(within(present).getByRole("button", { name: "Copiar dados anteriores" }));
    expect(within(present).getByRole("status")).toHaveTextContent("Não há dados de outubro para copiar.");
    expect(within(present).getByText("Luz")).toBeInTheDocument();
  });
});
