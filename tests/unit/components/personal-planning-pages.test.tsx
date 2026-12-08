import { beforeEach, describe, expect, it, vi } from "vitest";

class RedirectSignal extends Error {
  constructor(public readonly destination: string) {
    super(`REDIRECT:${destination}`);
  }
}
vi.mock("next/navigation", () => ({
  redirect: (destination: string) => {
    throw new RedirectSignal(destination);
  },
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/lib/auth", () => ({ requireUserId: vi.fn(async () => "user-1") }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("@/features/planning/components/app-header", () => ({ AppHeader: () => null }));
vi.mock("@/features/allocation/actions", () => ({ saveAllocation: vi.fn(), savePresentSplit: vi.fn() }));
vi.mock("@/features/personal-planning/actions", () => ({
  savePersonalIncome: vi.fn(),
  savePersonalPlannedExpenses: vi.fn(),
  confirmPersonalPlanning: vi.fn(),
}));
// Lista de desejos do seletor dos gastos livres (feature 021)
vi.mock("@/features/lists/queries", () => ({ getListItems: vi.fn(async () => []) }));
vi.mock("@/features/lists/actions", () => ({ addListItemToPlanning: vi.fn() }));

const context = vi.fn();
vi.mock("@/features/couple-planning/queries", () => ({
  getCoupleContext: (...args: unknown[]) => context(...args),
}));

const state = vi.fn();
vi.mock("@/features/personal-planning/queries", () => ({
  getPersonalPlanningState: (...args: unknown[]) => state(...args),
  getPersonalIncomeStep: vi.fn(async () => ({
    incomes: [],
    previousIncomes: [],
    presentPercentage: 50,
    freePercentage: 0,
  })),
  getPersonalExpensesStep: vi.fn(async () => ({
    current: { essentials: [], free: [], goals: [] },
    previous: { essentials: [], free: [], goals: [] },
    categories: [],
  })),
  getPersonalReviewData: vi.fn(async () => ({ month: "2026-11-01" })),
}));

import PersonalPlanningIncomePage from "@/app/[lang]/personal-planning/income/page";
import PersonalPlanningExpensesPage from "@/app/[lang]/personal-planning/expenses/page";
import PersonalPlanningEntryPage from "@/app/[lang]/personal-planning/page";
import PersonalPlanningReviewPage from "@/app/[lang]/personal-planning/review/page";

// Navegação do fluxo individual (feature 015, FR-014): a entrada e as regras de ordem das etapas

async function destinationOf(page: () => Promise<unknown>): Promise<string | null> {
  try {
    await page();
    return null;
  } catch (error) {
    if (error instanceof RedirectSignal) return error.destination;
    throw error;
  }
}

const NOTHING = {
  month: "2026-11-01",
  previousMonth: "2026-10-01",
  incomeSaved: false,
  expensesSaved: false,
  confirmed: false,
};
const INCOME = { ...NOTHING, incomeSaved: true };
const BOTH = { ...INCOME, expensesSaved: true };
const CONFIRMED = { ...BOTH, confirmed: true };
const PAGES = [
  PersonalPlanningEntryPage,
  PersonalPlanningIncomePage,
  PersonalPlanningExpensesPage,
  PersonalPlanningReviewPage,
];

describe("navegação do fluxo individual", () => {
  beforeEach(() => {
    state.mockReset();
    // Sem casal por padrão
    context.mockReset().mockResolvedValue(null);
  });

  it("a entrada leva à etapa certa conforme os carimbos", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(PersonalPlanningEntryPage)).toBe("/pt-BR/personal-planning/income");
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(PersonalPlanningEntryPage)).toBe("/pt-BR/personal-planning/expenses");
    state.mockResolvedValue(BOTH);
    expect(await destinationOf(PersonalPlanningEntryPage)).toBe("/pt-BR/personal-planning/review");
  });

  it("Gastos sem a Receita salva leva à Receita", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(PersonalPlanningExpensesPage)).toBe("/pt-BR/personal-planning/income");
  });

  it("Gastos com a Receita salva abre", async () => {
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(PersonalPlanningExpensesPage)).toBeNull();
  });

  it("a Revisão sem as etapas anteriores leva à primeira etapa não salva", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(PersonalPlanningReviewPage)).toBe("/pt-BR/personal-planning/income");
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(PersonalPlanningReviewPage)).toBe("/pt-BR/personal-planning/expenses");
  });

  it("a Revisão com as duas etapas salvas abre", async () => {
    state.mockResolvedValue(BOTH);
    expect(await destinationOf(PersonalPlanningReviewPage)).toBeNull();
  });

  it("com casal formado, toda página do fluxo leva ao fluxo do casal (FR-015a)", async () => {
    context.mockResolvedValue({ coupleId: "c", memberIds: ["a", "b"] });
    for (const confirmed of [false, true]) {
      state.mockResolvedValue({ ...BOTH, confirmed });
      for (const page of PAGES) {
        expect(await destinationOf(page)).toBe("/pt-BR/couple-planning");
      }
    }
  });

  it("sem casal e com o mês confirmado, toda página do fluxo leva à página Planejamento (FR-015a)", async () => {
    state.mockResolvedValue(CONFIRMED);
    for (const page of PAGES) {
      expect(await destinationOf(page)).toBe("/pt-BR/planning?view=individual");
    }
  });
});
