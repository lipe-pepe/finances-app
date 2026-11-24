import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleShareRow } from "@/features/planning/components/couple-share-row";

// Linha bloqueada "Gastos do Casal" (feature 015, FR-019)

const ROW = { name: "Gastos do Casal", hint: "Vem do planejamento do casal", amount: "R$ 312,00" };

describe("CoupleShareRow", () => {
  it("mostra o nome, o valor, o cadeado e a explicação", () => {
    render(
      <ul>
        <CoupleShareRow {...ROW} />
      </ul>,
    );
    const row = screen.getByRole("listitem");
    expect(row).toHaveTextContent("Gastos do Casal");
    expect(row).toHaveTextContent("R$ 312,00");
    expect(row).toHaveTextContent("Vem do planejamento do casal");
    expect(row.querySelector("svg.lucide-lock")).toHaveAttribute("aria-hidden", "true");
  });

  it("não tem botões de editar nem apagar", () => {
    render(
      <ul>
        <CoupleShareRow {...ROW} />
      </ul>,
    );
    expect(within(screen.getByRole("listitem")).queryAllByRole("button")).toHaveLength(0);
  });

  it("usa só tokens do tema, sem cor bruta", () => {
    const { container } = render(
      <ul>
        <CoupleShareRow {...ROW} />
      </ul>,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}|bg-\[|text-\[/i);
    expect(container.querySelector(".text-muted-foreground")).not.toBeNull();
  });
});
