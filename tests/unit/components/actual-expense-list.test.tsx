import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import type { CoupleControlExpense, CoupleControlPerson } from "@/lib/couple-control";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

const CATEGORIES = [{ id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Alimentação" }];
const ITEMS = [
  {
    id: "a1",
    name: "Mercado",
    amountCents: 23050,
    categoryId: CATEGORIES[0].id,
    categoryName: "Alimentação",
    spentOn: "2026-11-05",
    part: "essentials" as const,
    source: "personal" as const,
  },
];

describe("ActualExpenseList", () => {
  it("mostra o estado vazio", () => {
    render(<ActualExpenseList actualExpenses={[]} categories={CATEGORIES} showCategory />);
    expect(screen.getByText("Nenhum gasto registrado")).toBeInTheDocument();
  });

  it("mostra nome, valor, data e as ações de cada gasto", () => {
    render(<ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} showCategory />);
    expect(screen.getByText("Mercado")).toBeInTheDocument();
    expect(screen.getByText("R$ 230,50")).toBeInTheDocument();
    expect(screen.getByText("05/11/2026")).toBeInTheDocument();
    expect(screen.getByText("Alimentação")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Mercado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apagar Mercado" })).toBeInTheDocument();
  });

  it("omite a categoria quando uma categoria já está selecionada", () => {
    render(
      <ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} showCategory={false} />,
    );
    expect(screen.queryByText("Alimentação")).not.toBeInTheDocument();
  });

  it("mostra o ícone da categoria em cada gasto, com ou sem o nome da categoria", () => {
    const { container, rerender } = render(
      <ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} showCategory />,
    );
    expect(container.querySelector(".bg-category-food-soft")).not.toBeNull();
    rerender(
      <ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} showCategory={false} />,
    );
    expect(container.querySelector(".bg-category-food-soft")).not.toBeNull();
  });

  it("mostra a parte de cada gasto, mesmo sem a categoria (feature 006, FR-016)", () => {
    const items = [{ ...ITEMS[0], part: "free" as const }];
    const { rerender } = render(
      <ActualExpenseList actualExpenses={items} categories={CATEGORIES} showCategory />,
    );
    expect(screen.getByText("Livre")).toBeInTheDocument();
    rerender(<ActualExpenseList actualExpenses={items} categories={CATEGORIES} showCategory={false} />);
    expect(screen.getByText("Livre")).toBeInTheDocument();
  });

  describe("gastos do casal (feature 015, FR-024)", () => {
    const COUPLE_ITEM = {
      ...ITEMS[0],
      id: "c1",
      name: "Jantar do casal",
      source: "couple" as const,
    };

    it("mostra o coração e o rótulo junto da categoria, sem editar nem apagar", () => {
      const { container } = render(
        <ActualExpenseList actualExpenses={[COUPLE_ITEM]} categories={CATEGORIES} showCategory />,
      );
      expect(screen.getByText("Jantar do casal")).toBeInTheDocument();
      const label = screen.getByText("Gasto do casal");
      expect(label).toHaveClass("text-brand-ink");
      expect(label.querySelector("svg.lucide-heart")).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByText("Alimentação")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Apagar/ })).not.toBeInTheDocument();
      expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}|text-pink|bg-pink/i);
    });

    it("o rótulo aparece também sem o nome da categoria", () => {
      render(<ActualExpenseList actualExpenses={[COUPLE_ITEM]} categories={CATEGORIES} showCategory={false} />);
      expect(screen.getByText("Gasto do casal")).toBeInTheDocument();
    });

    it("um gasto individual continua igual, sem coração", () => {
      render(<ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} showCategory />);
      expect(screen.queryByText("Gasto do casal")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Editar Mercado" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Apagar Mercado" })).toBeInTheDocument();
    });

    it("misturados, só os individuais têm ações", () => {
      render(
        <ActualExpenseList actualExpenses={[COUPLE_ITEM, ...ITEMS]} categories={CATEGORIES} showCategory />,
      );
      expect(screen.getAllByRole("button", { name: /Editar/ })).toHaveLength(1);
      expect(screen.getAllByRole("button", { name: /Apagar/ })).toHaveLength(1);
    });
  });

  describe("modo casal (feature 016, FR-010)", () => {
    const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const PEOPLE: CoupleControlPerson[] = [
      { userId: ANA, firstName: "Ana", color: "pink", isMe: true },
      { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false },
    ];
    const BY_ANA: CoupleControlExpense = { ...ITEMS[0], id: "c1", name: "Mercado da Ana", source: "couple", paidByUserId: ANA };
    const BY_BRUNO: CoupleControlExpense = { ...ITEMS[0], id: "c2", name: "Cinema do Bruno", source: "couple", paidByUserId: BRUNO };

    it("mostra quem pagou com o primeiro nome e o ponto de cor, sem o coração", () => {
      const { container } = render(
        <ActualExpenseList
          actualExpenses={[BY_ANA, BY_BRUNO]}
          categories={CATEGORIES}
          showCategory
          couple={{ people: PEOPLE }}
        />,
      );
      const ana = screen.getByText("Pago por Ana");
      const bruno = screen.getByText("Pago por Bruno");
      const dot = ana.parentElement?.querySelector("[aria-hidden='true']");
      expect(dot).toHaveClass(USER_COLOR_BG_CLASSES.pink);
      expect(bruno.parentElement?.querySelector("[aria-hidden='true']")).toHaveClass(USER_COLOR_BG_CLASSES.green);
      expect(screen.queryByText("Gasto do casal")).not.toBeInTheDocument();
      expect(container.querySelector("svg.lucide-heart")).toBeNull();
    });

    it("sem o prop couple, o comportamento do Controle individual não muda (FR-015)", () => {
      render(<ActualExpenseList actualExpenses={[{ ...BY_ANA }]} categories={CATEGORIES} showCategory />);
      expect(screen.getByText("Gasto do casal")).toBeInTheDocument();
      expect(screen.queryByText(/Pago por/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
    });
  });
});
