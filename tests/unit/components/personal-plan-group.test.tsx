import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createExpense = vi.fn();
const updateExpense = vi.fn();
const deleteExpense = vi.fn();
vi.mock("@/features/expenses/actions", () => ({
  createExpense: (...args: unknown[]) => createExpense(...args),
  updateExpense: (...args: unknown[]) => updateExpense(...args),
  deleteExpense: (...args: unknown[]) => deleteExpense(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { PersonalPlanGroup } from "@/features/expenses/components/personal-plan-group";
import type { ExpenseItem } from "@/features/planning/queries";
import { renderWithI18n } from "../../setup/i18n";

// Uma parte do Momento Presente no planejamento individual, no formato da página do casal
// (feature 022, US1, FR-013 a FR-015)

const HOUSING = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" };
const LEISURE = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Lazer" };
const EXPENSES: ExpenseItem[] = [
  { id: "f1", name: "Cinema", amountCents: 5_000, categoryId: LEISURE.id, categoryName: "Lazer", part: "free" },
];

describe("PersonalPlanGroup", () => {
  beforeEach(() => {
    createExpense.mockReset().mockResolvedValue({ ok: true, data: { id: "novo" } });
    updateExpense.mockReset().mockResolvedValue({ ok: true, data: { id: "f1" } });
    deleteExpense.mockReset().mockResolvedValue({ ok: true, data: undefined });
  });

  it("usa os mesmos textos da página do casal", () => {
    renderWithI18n(<PersonalPlanGroup part="free" categories={[HOUSING, LEISURE]} expenses={EXPENSES} />);
    expect(screen.getByRole("heading", { name: "Gastos livres", level: 4 })).toBeInTheDocument();
    expect(screen.getByText("Total dos gastos livres")).toBeInTheDocument();
  });

  it("adicionar cria o gasto na parte do grupo, com a categoria escolhida", async () => {
    const user = userEvent.setup();
    renderWithI18n(<PersonalPlanGroup part="essentials" categories={[HOUSING]} expenses={[]} />);
    await user.type(screen.getByLabelText("Nome do gasto"), "Aluguel");
    await user.type(screen.getByLabelText(/Valor/), "1500");
    await user.click(screen.getByRole("combobox", { name: "Categoria" }));
    await user.click(await screen.findByRole("option", { name: "Moradia" }));
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() =>
      expect(createExpense).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Aluguel", amount: "1500,00", categoryId: HOUSING.id, part: "essentials" }),
      ),
    );
  });

  it("editar muda nome e valor e mantém a categoria do gasto", async () => {
    const user = userEvent.setup();
    renderWithI18n(<PersonalPlanGroup part="free" categories={[HOUSING, LEISURE]} expenses={EXPENSES} />);
    await user.click(screen.getByRole("button", { name: "Editar Cinema" }));
    const name = screen.getByDisplayValue("Cinema");
    await user.clear(name);
    await user.type(name, "Teatro");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(updateExpense).toHaveBeenCalledWith(
        "f1",
        expect.objectContaining({ name: "Teatro", amount: "50,00", categoryId: LEISURE.id }),
      ),
    );
  });

  it("apagar chama deleteExpense com o id", async () => {
    const user = userEvent.setup();
    renderWithI18n(<PersonalPlanGroup part="free" categories={[LEISURE]} expenses={EXPENSES} />);
    await user.click(screen.getByRole("button", { name: "Apagar Cinema" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Apagar" }));
    await waitFor(() => expect(deleteExpense).toHaveBeenCalledWith("f1"));
  });
});
