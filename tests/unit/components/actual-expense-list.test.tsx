import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
const deleteCoupleActualExpense = vi.fn();
vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("@/features/couple-home/actions", () => ({
  createCoupleActualExpense: vi.fn(),
  updateCoupleActualExpense: vi.fn(),
  deleteCoupleActualExpense: (...args: unknown[]) => deleteCoupleActualExpense(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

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
    render(<ActualExpenseList actualExpenses={[]} categories={CATEGORIES} />);
    expect(screen.getByText("Nenhum gasto registrado")).toBeInTheDocument();
  });

  it("mostra nome, valor, data e as ações de cada gasto", () => {
    render(<ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} />);
    expect(screen.getByText("Mercado")).toBeInTheDocument();
    expect(screen.getByText("R$ 230,50")).toBeInTheDocument();
    expect(screen.getByText("05/11/2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar Mercado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apagar Mercado" })).toBeInTheDocument();
  });

  it("o nome da categoria não aparece como texto na linha; o ícone tem o nome acessível (feature 017, FR-015)", () => {
    const { container } = render(<ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} />);
    expect(screen.queryByText("Alimentação")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Alimentação" })).toBeInTheDocument();
    expect(container.querySelector(".bg-category-food-soft")).not.toBeNull();
  });

  it("mostra a parte de cada gasto (feature 006, FR-016)", () => {
    const items = [{ ...ITEMS[0], part: "free" as const }];
    render(<ActualExpenseList actualExpenses={items} categories={CATEGORIES} />);
    expect(screen.getByText("Livre")).toBeInTheDocument();
  });

  describe("gastos do casal (feature 015, FR-024)", () => {
    const COUPLE_ITEM = {
      ...ITEMS[0],
      id: "c1",
      name: "Jantar do casal",
      source: "couple" as const,
    };

    it("mostra o coração pequeno no rosa da marca e o rótulo na cor da linha, sem editar nem apagar (feature 022, FR-021)", () => {
      const { container } = render(
        <ActualExpenseList actualExpenses={[COUPLE_ITEM]} categories={CATEGORIES} />,
      );
      expect(screen.getByText("Jantar do casal")).toBeInTheDocument();
      const label = screen.getByText("Gasto do casal");
      expect(label).not.toHaveClass("text-brand-ink");
      expect(label).not.toHaveClass("font-medium");
      const heart = label.querySelector("svg.lucide-heart-handshake");
      expect(heart).toHaveAttribute("aria-hidden", "true");
      expect(heart).toHaveClass("size-3", "text-primary");
      expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Apagar/ })).not.toBeInTheDocument();
      expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}|text-pink|bg-pink/i);
    });

    it("um gasto individual continua igual, sem coração", () => {
      render(<ActualExpenseList actualExpenses={ITEMS} categories={CATEGORIES} />);
      expect(screen.queryByText("Gasto do casal")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Editar Mercado" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Apagar Mercado" })).toBeInTheDocument();
    });

    it("misturados, só os individuais têm ações", () => {
      render(
        <ActualExpenseList actualExpenses={[COUPLE_ITEM, ...ITEMS]} categories={CATEGORIES} />,
      );
      expect(screen.getAllByRole("button", { name: /Editar/ })).toHaveLength(1);
      expect(screen.getAllByRole("button", { name: /Apagar/ })).toHaveLength(1);
    });
  });

  describe("modo casal (feature 016, FR-010)", () => {
    const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const PEOPLE: CoupleControlPerson[] = [
      { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
      { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
    ];
    const BY_ANA: CoupleControlExpense = { ...ITEMS[0], id: "c1", name: "Mercado da Ana", source: "couple", paidByUserId: ANA };
    const BY_BRUNO: CoupleControlExpense = { ...ITEMS[0], id: "c2", name: "Cinema do Bruno", source: "couple", paidByUserId: BRUNO };

    it("mostra quem pagou com o primeiro nome e o ponto de cor, sem o coração", () => {
      const { container } = render(
        <ActualExpenseList
          actualExpenses={[BY_ANA, BY_BRUNO]}
          categories={CATEGORIES}
         
          couple={{ people: PEOPLE }}
        />,
      );
      const ana = screen.getByText("Pago por Ana");
      const bruno = screen.getByText("Pago por Bruno");
      // Mesma cor e tamanho dos outros textos da linha (feature 022, FR-020)
      expect(ana.parentElement).not.toHaveClass("font-medium");
      expect(ana.parentElement).not.toHaveClass("text-foreground");
      const dot = ana.parentElement?.querySelector("[aria-hidden='true']");
      expect(dot).toHaveClass(USER_COLOR_BG_CLASSES.pink);
      expect(bruno.parentElement?.querySelector("[aria-hidden='true']")).toHaveClass(USER_COLOR_BG_CLASSES.green);
      expect(screen.queryByText("Gasto do casal")).not.toBeInTheDocument();
      expect(container.querySelector("svg.lucide-heart-handshake")).toBeNull();
    });

    describe("editar e apagar por qualquer membro (FR-012)", () => {
      beforeEach(() => {
        refresh.mockReset();
        deleteCoupleActualExpense.mockReset();
      });

      function renderCouple() {
        return render(
          <ActualExpenseList
            actualExpenses={[BY_ANA, BY_BRUNO]}
            categories={CATEGORIES}
           
            couple={{ people: PEOPLE }}
          />,
        );
      }

      it("todas as linhas têm lápis e lixeira, inclusive as do outro membro", () => {
        renderCouple();
        expect(screen.getByRole("button", { name: "Editar Mercado da Ana" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Editar Cinema do Bruno" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Apagar Mercado da Ana" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Apagar Cinema do Bruno" })).toBeInTheDocument();
      });

      it("confirmar a exclusão chama deleteCoupleActualExpense com o id", async () => {
        deleteCoupleActualExpense.mockResolvedValue({ ok: true, data: undefined });
        renderCouple();
        await userEvent.click(screen.getByRole("button", { name: "Apagar Cinema do Bruno" }));
        await userEvent.click(await screen.findByRole("button", { name: "Apagar" }));
        await waitFor(() => expect(deleteCoupleActualExpense).toHaveBeenCalledWith("c2"));
      });

      it("NOT_FOUND mostra a mensagem genérica e atualiza a lista", async () => {
        deleteCoupleActualExpense.mockResolvedValue({ ok: false, error: { code: "NOT_FOUND" } });
        renderCouple();
        await userEvent.click(screen.getByRole("button", { name: "Apagar Cinema do Bruno" }));
        await userEvent.click(await screen.findByRole("button", { name: "Apagar" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
        expect(refresh).toHaveBeenCalled();
      });
    });

    it("sem o prop couple, o comportamento do Controle individual não muda (FR-015)", () => {
      render(<ActualExpenseList actualExpenses={[{ ...BY_ANA }]} categories={CATEGORIES} />);
      expect(screen.getByText("Gasto do casal")).toBeInTheDocument();
      expect(screen.queryByText(/Pago por/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();
    });
  });
});
