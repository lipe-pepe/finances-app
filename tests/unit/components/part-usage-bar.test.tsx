import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PartUsageBar } from "@/features/control/components/part-usage-bar";
import type { PresentPart } from "@/lib/present-parts";

const SPENT = { essentials: 120000, free: 5000 };
const PERCENTAGES = { essentials: 65, free: 5 };

function renderBar(activePart: PresentPart | null = null, spent = SPENT) {
  const onToggle = vi.fn();
  render(
    <PartUsageBar
      spentByPart={spent}
      limitCents={700000}
      percentages={PERCENTAGES}
      activePart={activePart}
      onToggle={onToggle}
    />,
  );
  return onToggle;
}

describe("PartUsageBar (US5)", () => {
  it("tem um trecho por parte, na cor da parte e com largura pelo gasto (FR-024)", () => {
    renderBar();
    const essentials = screen.getByTestId("part-segment-essentials");
    expect(essentials).toHaveClass("bg-part-essentials");
    expect(parseFloat(essentials.style.width)).toBeCloseTo(17.14, 1);
    expect(screen.getByTestId("part-segment-free")).toHaveClass("bg-part-free");
  });

  it("a legenda tem botões alternáveis com nome, % e gasto (FR-027, FR-030)", () => {
    renderBar();
    const free = screen.getByRole("button", { name: "Livre, 5% da Receita, gasto R$ 50,00" });
    expect(free).toHaveAttribute("aria-pressed", "false");
    expect(free).toHaveClass("min-h-11");
    expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(2);
  });

  it("clicar no botão da legenda ou no trecho chama onToggle (FR-026)", async () => {
    const onToggle = renderBar();
    await userEvent.click(screen.getByRole("button", { name: /^Gastos Essenciais,/ }));
    expect(onToggle).toHaveBeenCalledWith("essentials");
    await userEvent.click(screen.getByTestId("part-segment-free"));
    expect(onToggle).toHaveBeenLastCalledWith("free");
  });

  it("destaca a parte ativa e atenua os outros trechos (FR-030)", () => {
    renderBar("free");
    expect(screen.getByRole("button", { name: /^Livre,/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("part-segment-essentials")).toHaveClass("opacity-40");
    expect(screen.getByTestId("part-segment-free")).not.toHaveClass("opacity-40");
  });

  it("mostra o tooltip com nome e porcentagem ao focar (FR-025)", async () => {
    renderBar();
    await userEvent.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Gastos Essenciais · 65% da Receita");
  });

  it("parte sem gasto não tem trecho, mas continua ativável pela legenda", async () => {
    const onToggle = renderBar(null, { essentials: 120000, free: 0 });
    expect(screen.queryByTestId("part-segment-free")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
    expect(onToggle).toHaveBeenCalledWith("free");
  });
});

describe("PartUsageBar com percentBase=\"limit\" (feature 016, FR-009)", () => {
  it("usa os textos de porcentagem do limite", async () => {
    render(
      <PartUsageBar
        spentByPart={SPENT}
        limitCents={700000}
        percentages={{ essentials: 60, free: 40 }}
        percentBase="limit"
        activePart={null}
        onToggle={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Livre, 40% do limite, gasto R$ 50,00" }),
    ).toBeInTheDocument();
    await userEvent.hover(screen.getByTestId("part-segment-essentials"));
    expect(await screen.findAllByText("Gastos Essenciais · 60% do limite")).not.toHaveLength(0);
  });

  it("sem o prop, os textos continuam sendo da Receita", () => {
    renderBar();
    expect(screen.getByRole("button", { name: "Livre, 5% da Receita, gasto R$ 50,00" })).toBeInTheDocument();
  });
});
