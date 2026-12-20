import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleShares } from "@/features/month-closing/components/couple-shares";
import { sumPaidByUser } from "@/features/month-closing/settlement";
import { ANA, BRUNO, coupleControl } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";

// "Cada um na sua parte" (spec 025, FR-015)

describe("CoupleShares", () => {
  function renderShares() {
    const control = coupleControl();
    return renderWithI18n(
      <CoupleShares people={control.people} paidByUser={sumPaidByUser(control.expenses)} />,
    );
  }

  it("mostra, por pessoa, nome, porcentagem, quanto pagou, a parte e a diferença", () => {
    renderShares();
    const [ana, bruno] = screen.getAllByRole("listitem");
    expect(ana).toHaveTextContent("Ana");
    expect(ana).toHaveTextContent("60%");
    expect(ana).toHaveTextContent("Pagou R$ 500,00");
    expect(ana).toHaveTextContent("Parte R$ 1.800,00");
    expect(ana).toHaveTextContent("R$ 1.300,00 abaixo da parte");

    expect(bruno).toHaveTextContent("Bruno");
    expect(bruno).toHaveTextContent("40%");
    expect(bruno).toHaveTextContent("Pagou R$ 2.500,00");
    expect(bruno).toHaveTextContent("Parte R$ 1.200,00");
    expect(bruno).toHaveTextContent("R$ 1.300,00 além da parte");
  });

  it("'além da parte' vem com estilo de alerta e ícone; 'abaixo' é positivo", () => {
    renderShares();
    const [ana, bruno] = screen.getAllByRole("listitem");
    const above = within(bruno).getByText("R$ 1.300,00 além da parte");
    expect(above).toHaveClass("text-destructive");
    expect(above.querySelector("svg")).toBeInTheDocument();
    const below = within(ana).getByText("R$ 1.300,00 abaixo da parte");
    expect(below).not.toHaveClass("text-destructive");
  });

  it("a cor da pessoa vem com o primeiro nome ao lado", () => {
    renderShares();
    for (const person of [ANA, BRUNO]) {
      const item = screen.getByText(person.firstName).closest("li") as HTMLElement;
      expect(item.querySelector("[aria-hidden='true'].rounded-full")).toBeInTheDocument();
    }
  });

  it("gasto igual à parte não é 'além da parte'", () => {
    renderWithI18n(
      <CoupleShares people={[ANA, BRUNO]} paidByUser={{ a: 180_000, b: 0 }} />,
    );
    expect(screen.queryByText(/além da parte/)).not.toBeInTheDocument();
    expect(screen.getByText("R$ 0,00 abaixo da parte")).toBeInTheDocument();
  });
});
