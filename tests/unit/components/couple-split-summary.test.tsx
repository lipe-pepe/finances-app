import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleSplitSummary } from "@/features/couple-planning/components/couple-plan-page/couple-split-summary";
import type { CouplePlanSplitPerson } from "@/features/couple-planning/queries";
import { renderWithI18n } from "../../setup/i18n";

// Divisão do total de cada aba entre as duas pessoas (feature 017, US1)

const PEOPLE: CouplePlanSplitPerson[] = [
  { userId: "u1", firstName: "Ana", color: "red", isMe: true, percent: 60, presentCents: 60_000, futureCents: 30_000 },
  { userId: "u2", firstName: "Bruno", color: "blue", isMe: false, percent: 40, presentCents: 40_000, futureCents: 20_000 },
];

describe("CoupleSplitSummary", () => {
  it("uma linha por pessoa, com nome, valor e porcentagem, o usuário logado primeiro", () => {
    renderWithI18n(<CoupleSplitSummary people={PEOPLE} moment="present" />);
    const rows = within(screen.getByRole("list", { name: "Divisão entre o casal" })).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Ana");
    expect(rows[0]).toHaveTextContent("R$ 600,00");
    expect(rows[0]).toHaveTextContent("60%");
    expect(rows[1]).toHaveTextContent("Bruno");
    expect(rows[1]).toHaveTextContent("R$ 400,00");
    expect(rows[1]).toHaveTextContent("40%");
    expect(screen.getByRole("heading", { name: "Quanto cabe a cada um" })).toBeInTheDocument();
  });

  it("a bolinha de cor fica junto do nome e é decorativa", () => {
    renderWithI18n(<CoupleSplitSummary people={PEOPLE} moment="present" />);
    const dot = screen.getByText("Ana").previousElementSibling;
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot).toHaveClass("bg-user-red");
  });

  it("no momento futuro usa os valores das metas", () => {
    renderWithI18n(<CoupleSplitSummary people={PEOPLE} moment="future" />);
    expect(screen.getByText("R$ 300,00")).toBeInTheDocument();
    expect(screen.getByText("R$ 200,00")).toBeInTheDocument();
  });

  it("total zero mostra R$ 0,00 e as porcentagens", () => {
    const zero = PEOPLE.map((person) => ({ ...person, percent: 50, presentCents: 0, futureCents: 0 }));
    renderWithI18n(<CoupleSplitSummary people={zero} moment="present" />);
    expect(screen.getAllByText("R$ 0,00")).toHaveLength(2);
    expect(screen.getAllByText("50%")).toHaveLength(2);
  });
});
