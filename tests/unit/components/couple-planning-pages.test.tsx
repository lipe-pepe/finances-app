import { render, screen } from "@testing-library/react";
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
// Lista de desejos do seletor dos gastos livres (feature 021)
vi.mock("@/features/wishlist/queries", () => ({ getWishes: vi.fn(async () => []) }));
vi.mock("@/features/wishlist/actions", () => ({ addWishToPlanning: vi.fn() }));
vi.mock("@/features/wishlist/components/planning-wish-picker", () => ({ PlanningWishPicker: () => null }));
// Server Component assíncrono: o render do cliente do teste não o resolve
vi.mock("@/components/back-link", () => ({
  BackLink: ({ href }: { href: string }) => <a href={href}>Voltar</a>,
}));
vi.mock("@/features/couple-planning/actions", () => ({
  saveCoupleIncomes: vi.fn(),
  saveCouplePlannedExpenses: vi.fn(),
  confirmCouplePlanning: vi.fn(),
  createCouplePlannedItem: vi.fn(),
  updateCouplePlannedItem: vi.fn(),
  deleteCouplePlannedItem: vi.fn(),
}));

const state = vi.fn();
const people = vi.fn();
const context = vi.fn();
vi.mock("@/features/couple-planning/queries", () => ({
  getCoupleContext: (...args: unknown[]) => context(...args),
  getCouplePlanningState: (...args: unknown[]) => state(...args),
  getCouplePlanningPeople: (...args: unknown[]) => people(...args),
  getCoupleIncomeStep: vi.fn(async () => []),
  getCoupleExpensesStep: vi.fn(async () => ({
    current: { essentials: [], free: [], goals: [] },
    previous: { essentials: [], free: [], goals: [] },
    categories: [],
  })),
  getCoupleReview: vi.fn(async () => ({ month: "2026-11-01" })),
  getCouplePlanPageData: vi.fn(async () => ({
    month: "2026-11-01",
    essentials: [],
    free: [],
    goals: [],
    essentialsCents: 0,
    freeCents: 0,
    goalsCents: 0,
    categories: [],
    split: {
      people: [
        { userId: "user-1", firstName: "Ana", color: "red", isMe: true, percent: 50, presentCents: 0, futureCents: 0 },
        { userId: "user-2", firstName: "Bruno", color: "blue", isMe: false, percent: 50, presentCents: 0, futureCents: 0 },
      ],
    },
  })),
}));

import CouplePlanPage from "@/app/[lang]/planning/couple/page";
import CouplePlanningLayout from "@/app/[lang]/couple-planning/layout";
import CouplePlanningEntryPage from "@/app/[lang]/couple-planning/page";
import CouplePlanningExpensesPage from "@/app/[lang]/couple-planning/expenses/page";
import CouplePlanningIncomePage from "@/app/[lang]/couple-planning/income/page";
import CouplePlanningReviewPage from "@/app/[lang]/couple-planning/review/page";

// Navegação do fluxo do planejamento do casal (feature 012, FR-025, FR-031, research R9)

async function destinationOf(page: () => Promise<unknown>): Promise<string | null> {
  try {
    await page();
    return null;
  } catch (error) {
    if (error instanceof RedirectSignal) return error.destination;
    throw error;
  }
}

const NOTHING = { month: "2026-11-01", previousMonth: "2026-10-01", incomeSaved: false, expensesSaved: false, confirmed: false };
const INCOME = { ...NOTHING, incomeSaved: true };
const BOTH = { ...INCOME, expensesSaved: true };
const CONFIRMED = { ...BOTH, confirmed: true };
const PEOPLE = [{ userId: "a" }, { userId: "b" }];

describe("navegação do fluxo do casal", () => {
  beforeEach(() => {
    state.mockReset();
    people.mockReset().mockResolvedValue(PEOPLE);
    context.mockReset().mockResolvedValue({ coupleId: "c", memberIds: ["a", "b"] });
  });

  it("sem casal, o layout e todas as páginas levam à aba Casal da Home", async () => {
    context.mockResolvedValue(null);
    state.mockResolvedValue(null);
    people.mockResolvedValue(null);
    expect(await destinationOf(() => CouplePlanningLayout({ children: null }))).toBe("/pt-BR?view=couple");
    for (const page of [
      CouplePlanningEntryPage,
      CouplePlanningIncomePage,
      CouplePlanningExpensesPage,
      CouplePlanningReviewPage,
    ]) {
      expect(await destinationOf(page)).toBe("/pt-BR?view=couple");
    }
  });

  it("com casal, o layout não redireciona", async () => {
    expect(await destinationOf(() => CouplePlanningLayout({ children: null }))).toBeNull();
  });

  it("a entrada leva à etapa certa", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(CouplePlanningEntryPage)).toBe("/pt-BR/couple-planning/income");
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(CouplePlanningEntryPage)).toBe("/pt-BR/couple-planning/expenses");
    state.mockResolvedValue(BOTH);
    expect(await destinationOf(CouplePlanningEntryPage)).toBe("/pt-BR/couple-planning/review");
  });

  it("planejamento confirmado: toda página do fluxo leva à página livre do casal (feature 015, FR-015b)", async () => {
    state.mockResolvedValue(CONFIRMED);
    for (const page of [
      CouplePlanningEntryPage,
      CouplePlanningIncomePage,
      CouplePlanningExpensesPage,
      CouplePlanningReviewPage,
    ]) {
      expect(await destinationOf(page)).toBe("/pt-BR/planning/couple");
    }
  });

  it("abrir Gastos ou Revisão antes da hora leva à primeira etapa não salva", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(CouplePlanningExpensesPage)).toBe("/pt-BR/couple-planning/income");
    expect(await destinationOf(CouplePlanningReviewPage)).toBe("/pt-BR/couple-planning/income");
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(CouplePlanningReviewPage)).toBe("/pt-BR/couple-planning/expenses");
  });

  it("as etapas abrem quando as anteriores estão salvas; a Receita sempre abre", async () => {
    state.mockResolvedValue(NOTHING);
    expect(await destinationOf(CouplePlanningIncomePage)).toBeNull();
    state.mockResolvedValue(INCOME);
    expect(await destinationOf(CouplePlanningExpensesPage)).toBeNull();
    state.mockResolvedValue(BOTH);
    expect(await destinationOf(CouplePlanningReviewPage)).toBeNull();
  });

  describe("página livre do casal (feature 015, FR-015c)", () => {
    const open = () => CouplePlanPage({ searchParams: Promise.resolve({}) });

    it("sem casal, volta à aba Casal da Home", async () => {
      context.mockResolvedValue(null);
      state.mockResolvedValue(null);
      expect(await destinationOf(open)).toBe("/pt-BR?view=couple");
    });

    it("com o planejamento do casal não confirmado, leva ao fluxo do casal", async () => {
      state.mockResolvedValue(BOTH);
      expect(await destinationOf(open)).toBe("/pt-BR/couple-planning");
    });

    it("com o planejamento do casal confirmado, abre", async () => {
      state.mockResolvedValue(CONFIRMED);
      expect(await destinationOf(open)).toBeNull();
    });

    it("o título é só Planejamento do casal e o mês e o ano vão no subtítulo (feature 017, FR-001)", async () => {
      state.mockResolvedValue(CONFIRMED);
      render(await open());
      expect(screen.getByRole("heading", { level: 2, name: "Planejamento do casal" })).toBeInTheDocument();
      expect(screen.queryByText(/Planejamento do casal de/)).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/pt-BR?view=couple");
      expect(screen.getByText(/^[A-ZÀ-Ú][a-zç]+ de \d{4}$/)).toBeInTheDocument();
    });
  });
});
