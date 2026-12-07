import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/expenses/actions", () => ({
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
}));
vi.mock("@/features/allocation/actions", () => ({ saveAllocation: vi.fn(), savePresentSplit: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { ExpenseSection } from "@/features/expenses/components/expense-section";
import type { ExpenseItem } from "@/features/planning/queries";
import type { CoupleShareCents } from "@/lib/couple-share";
import { I18nTestWrapper, resolveServer } from "../../setup/i18n";

// Momento Presente do planejamento individual sem o seletor de parte (feature 022, US1, FR-013)

const HOUSING = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Moradia" };
const EXPENSES: ExpenseItem[] = [
  { id: "e1", name: "Aluguel", amountCents: 150_000, categoryId: HOUSING.id, categoryName: "Moradia", part: "essentials" },
  { id: "f1", name: "Cinema", amountCents: 5_000, categoryId: HOUSING.id, categoryName: "Moradia", part: "free" },
];

function wrapper({ children }: { children: ReactNode }) {
  return (
    <I18nTestWrapper>
      <AllocationProvider initialEssentialPercentage={70} initialFreePercentage={5}>
        {children}
      </AllocationProvider>
    </I18nTestWrapper>
  );
}

async function renderSection(coupleShare: CoupleShareCents | null = null) {
  render(
    await resolveServer(
      <ExpenseSection
        expenses={EXPENSES}
        categories={[HOUSING]}
        expensesTotalCents={155_000}
        expensesTotalCentsByPart={{ essentials: 150_000, free: 5_000 }}
        revenueCents={1_000_000}
        coupleShare={coupleShare}
        listPickers={{
          essentials: <button type="button">Adicionar da lista de pendências</button>,
          free: <button type="button">Adicionar da lista de desejos</button>,
        }}
      />,
    ),
    { wrapper },
  );
}

/** O grupo inteiro de uma parte pelo título. */
function groupOf(title: string): HTMLElement {
  return screen.getByRole("heading", { name: title, level: 4 }).closest("[aria-busy]") as HTMLElement;
}

describe("ExpenseSection (feature 022, US1)", () => {
  it("pendências ficam nos essenciais e desejos nos livres (feature 023)", async () => {
    await renderSection();
    const pending = { name: "Adicionar da lista de pendências" };
    const wish = { name: "Adicionar da lista de desejos" };
    expect(within(groupOf("Gastos essenciais")).getByRole("button", pending)).toBeInTheDocument();
    expect(within(groupOf("Gastos essenciais")).queryByRole("button", wish)).not.toBeInTheDocument();
    expect(within(groupOf("Gastos livres")).getByRole("button", wish)).toBeInTheDocument();
  });

  it("não tem o seletor de parte", async () => {
    await renderSection();
    expect(screen.queryByRole("combobox", { name: "Parte" })).not.toBeInTheDocument();
  });

  it("mostra Gastos essenciais e, depois, Gastos livres", async () => {
    await renderSection();
    const headings = screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["Gastos essenciais", "Gastos livres"]);
    expect(within(groupOf("Gastos essenciais")).getByText("Aluguel")).toBeInTheDocument();
    expect(within(groupOf("Gastos livres")).getByText("Cinema")).toBeInTheDocument();
  });

  it("cada parte mostra o planejado em relação ao valor da parte", async () => {
    await renderSection();
    expect(within(groupOf("Gastos essenciais")).getByTestId("part-budget-essentials")).toBeInTheDocument();
    expect(within(groupOf("Gastos livres")).getByTestId("part-budget-free")).toBeInTheDocument();
  });

  it("o seletor de desejos aparece só em Gastos livres (feature 021, FR-021)", async () => {
    await renderSection();
    const trigger = { name: "Adicionar da lista de desejos" };
    expect(within(groupOf("Gastos livres")).getByRole("button", trigger)).toBeInTheDocument();
    expect(within(groupOf("Gastos essenciais")).queryByRole("button", trigger)).not.toBeInTheDocument();
  });

  it("os itens não mostram o nome da categoria nem a parte embaixo do nome (FR-015)", async () => {
    await renderSection();
    expect(screen.queryByText("Moradia")).not.toBeInTheDocument();
    expect(screen.queryByText("Livre")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Moradia" })).toHaveLength(2);
  });

  it('a linha bloqueada "Gastos do Casal" aparece na parte certa, só com valor (feature 015)', async () => {
    await renderSection({ essentialsCents: 40_800, freeCents: 0, goalsCents: 0 });
    const row = within(groupOf("Gastos essenciais")).getByTestId("couple-share-row");
    expect(row).toHaveTextContent("Gastos do Casal");
    expect(row).toHaveTextContent("R$ 408,00");
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
    expect(within(groupOf("Gastos livres")).queryByTestId("couple-share-row")).not.toBeInTheDocument();
  });
});
