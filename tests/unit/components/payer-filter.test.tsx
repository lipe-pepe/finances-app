import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PayerFilter } from "@/features/couple-control/components/payer-filter";
import type { CoupleControlPerson } from "@/lib/couple-control";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

// Filtro de quem pagou do Controle do casal (feature 016, FR-010a)

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PEOPLE: CoupleControlPerson[] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];

describe("PayerFilter", () => {
  it("é um grupo nomeado com Todos e as duas pessoas", () => {
    render(<PayerFilter people={PEOPLE} value={null} onChange={vi.fn()} />);
    const group = screen.getByRole("group", { name: "Quem pagou" });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Ana" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Bruno" })).toHaveAttribute("aria-pressed", "false");
  });

  it("marca como pressionada a pessoa escolhida", () => {
    render(<PayerFilter people={PEOPLE} value={BRUNO} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Bruno" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "false");
  });

  it("cada pessoa tem o ponto de cor (aria-hidden) junto do primeiro nome", () => {
    render(<PayerFilter people={PEOPLE} value={null} onChange={vi.fn()} />);
    const ana = screen.getByRole("button", { name: "Ana" });
    expect(ana).toHaveTextContent("Ana");
    expect(ana.querySelector("[aria-hidden='true']")).toHaveClass(USER_COLOR_BG_CLASSES.pink);
    expect(screen.getByRole("button", { name: "Bruno" }).querySelector("[aria-hidden='true']")).toHaveClass(
      USER_COLOR_BG_CLASSES.green,
    );
  });

  it("clicar chama onChange com o id ou com null", async () => {
    const onChange = vi.fn();
    render(<PayerFilter people={PEOPLE} value={ANA} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Bruno" }));
    expect(onChange).toHaveBeenLastCalledWith(BRUNO);
    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("os botões têm alvo de pelo menos 44 px", () => {
    render(<PayerFilter people={PEOPLE} value={null} onChange={vi.fn()} />);
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveClass("min-h-11");
      expect(button).toHaveClass("min-w-11");
    }
  });
});
