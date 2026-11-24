import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CoupleChartViewToggle } from "@/features/couple-control/components/couple-chart-view-toggle";
import { renderWithI18n } from "../../setup/i18n";

// Seletor do gráfico do Controle do casal (feature 017, FR-007)

describe("CoupleChartViewToggle", () => {
  it("dois botões num grupo nomeado, com o ativo em aria-pressed", () => {
    renderWithI18n(<CoupleChartViewToggle value="people" onChange={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Ver gráfico por" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quem gastou" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Tipo de gasto" })).toHaveAttribute("aria-pressed", "false");
  });

  it("avisa o pai com o valor da visão", async () => {
    const onChange = vi.fn();
    renderWithI18n(<CoupleChartViewToggle value="people" onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(onChange).toHaveBeenCalledWith("type");
  });

  it("os alvos têm pelo menos 44 px", () => {
    renderWithI18n(<CoupleChartViewToggle value="type" onChange={vi.fn()} />);
    for (const button of screen.getAllByRole("button")) expect(button).toHaveClass("min-h-11");
  });
});
