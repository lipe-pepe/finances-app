import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/pt-BR/wishlist",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth", () => ({ requireUserId: vi.fn(async () => "user-1") }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("@/features/profile/queries", () => ({
  getProfile: vi.fn(async () => ({
    firstName: "Ana",
    lastName: "Souza",
    email: "ana@teste.local",
    avatarUrl: null,
    initials: "AS",
    displayName: "Ana Souza",
    currency: "BRL",
  })),
}));
vi.mock("@/features/wishlist/actions", () => ({
  createWish: vi.fn(),
  updateWish: vi.fn(),
  deleteWish: vi.fn(),
  addWishToPlanning: vi.fn(),
}));
vi.mock("@/features/couple-planning/actions", () => ({ saveCouplePlannedExpenses: vi.fn() }));
vi.mock("@/features/allocation/actions", () => ({ saveAllocation: vi.fn(), savePresentSplit: vi.fn() }));
vi.mock("@/features/expenses/actions", () => ({
  createExpense: vi.fn(),
  updateExpense: vi.fn(),
  deleteExpense: vi.fn(),
}));

import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { ExpensesStep } from "@/features/couple-planning/components/expenses-step";
import { ExpenseSection } from "@/features/expenses/components/expense-section";
import { AppHeader } from "@/features/planning/components/app-header";
import { WishList } from "@/features/wishlist/components/wish-list";
import { WishPicker } from "@/features/wishlist/components/wish-picker";
import type { WishItem } from "@/features/wishlist/queries";
import { createWishSchema, wishUrlSchema } from "@/features/wishlist/schemas";
import { renderWithI18n, resolveServer } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/021-wishlist/spec.md (Princípio II): navegação, lista,
// validação e o seletor nos gastos livres.

const SHIRT: WishItem = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Camisa listrada",
  amountCents: 12_000,
  url: "https://loja.exemplo/camisa",
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: false,
};
const PLANNED: WishItem = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Tênis",
  amountCents: 45_000,
  url: null,
  categoryId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  categoryName: "Vestuário",
  plannedThisMonth: true,
};

describe("Spec 021 — Lista de Desejos", () => {
  it("FR-001 e FR-002: o cabeçalho tem Planejamento e Lista de Desejos; o atual tem aria-current", async () => {
    renderWithI18n(await AppHeader({ current: "wishlist" }));
    const nav = screen.getByRole("navigation", { name: "Navegação principal" });
    expect(within(nav).getByRole("link", { name: "Planejamento" })).toHaveAttribute("href", "/pt-BR");
    const wishlist = within(nav).getByRole("link", { name: "Lista de Desejos" });
    expect(wishlist).toHaveAttribute("href", "/pt-BR/wishlist");
    expect(wishlist).toHaveAttribute("aria-current", "page");
    // Sinal além da cor: o peso (a borda inferior saiu na feature 022, FR-002)
    expect(wishlist).toHaveClass("font-semibold");
  });

  it("FR-009 e FR-010: o desejo com link abre em nova aba, sem mostrar o endereço", async () => {
    renderWithI18n(await resolveServer(<WishList scope="individual" categories={[]} wishes={[SHIRT]} />));
    const link = screen.getByRole("link", { name: /Camisa listrada/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.queryByText(/loja\.exemplo/)).not.toBeInTheDocument();
  });

  it("FR-017 a FR-019: nome, valor e link são validados; o link é normalizado e javascript: recusado", () => {
    const schema = createWishSchema("pt-BR");
    expect(schema.safeParse({ scope: "individual", name: " ", amount: "1,00" }).success).toBe(false);
    expect(schema.safeParse({ scope: "individual", name: "Camisa", amount: "0" }).success).toBe(false);
    expect(wishUrlSchema.parse("loja.com/camisa")).toBe("https://loja.com/camisa");
    expect(wishUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
  });

  it("FR-021 e FR-022: o seletor fica só na parte Gastos livres do planejamento", async () => {
    // Desde a feature 022, as duas partes aparecem em sequência, sem o seletor de parte
    renderWithI18n(
      <AllocationProvider initialEssentialPercentage={70} initialFreePercentage={5}>
        {await resolveServer(
          <ExpenseSection
            expenses={[]}
            categories={[]}
            expensesTotalCents={0}
            expensesTotalCentsByPart={{ essentials: 0, free: 0 }}
            revenueCents={0}
            wishPicker={<WishPicker scope="individual" wishes={[SHIRT]} onPick={vi.fn()} />}
          />,
        )}
      </AllocationProvider>,
    );
    const trigger = { name: "Adicionar da lista de desejos" };
    const group = (title: string) =>
      screen.getByRole("heading", { name: title, level: 4 }).closest("[aria-busy]") as HTMLElement;
    expect(within(group("Gastos livres")).getByRole("button", trigger)).toBeInTheDocument();
    expect(within(group("Gastos essenciais")).queryByRole("button", trigger)).not.toBeInTheDocument();
  });

  it("FR-023: na etapa, escolher um desejo cria o item livre com nome e valor (categoria do desejo desde a feature 022)", async () => {
    const user = userEvent.setup();
    const other = { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", name: "Outros" };
    renderWithI18n(
      <ExpensesStep
        month="2026-12-01"
        initial={{ essentials: [], free: [], goals: [] }}
        categories={[other]}
        onSave={vi.fn()}
        wishes={{ scope: "individual", items: [SHIRT] }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Adicionar da lista de desejos" }));
    await user.click(await screen.findByRole("menuitem", { name: /Camisa listrada/ }));
    const free = screen.getByRole("heading", { name: "Gastos livres", level: 4 }).closest("div.flex-col") as HTMLElement;
    expect(within(free).getByText("Camisa listrada")).toBeInTheDocument();
    expect(within(free).getAllByText(/R\$\s120,00/).length).toBeGreaterThan(0);
  });

  it("FR-033 e FR-034: o desejo planejado no mês tem o selo e fica desabilitado no seletor", async () => {
    const { unmount } = renderWithI18n(
      await resolveServer(<WishList scope="individual" categories={[]} wishes={[PLANNED]} />),
    );
    expect(screen.getByText("No planejamento deste mês")).toBeInTheDocument();
    unmount();

    const user = userEvent.setup();
    const onPick = vi.fn();
    renderWithI18n(<WishPicker scope="individual" wishes={[PLANNED]} onPick={onPick} />);
    await user.click(screen.getByRole("button", { name: "Adicionar da lista de desejos" }));
    const item = await screen.findByRole("menuitem", { name: /Tênis/ });
    expect(item).toHaveAttribute("aria-disabled", "true");
    await user.click(item);
    expect(onPick).not.toHaveBeenCalled();
  });
});
