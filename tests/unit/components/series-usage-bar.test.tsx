import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SeriesUsageBar, type UsageSeries } from "@/features/control/components/series-usage-bar";
import { renderWithI18n } from "../../setup/i18n";

// Barra de uso genérica por série (feature 014, T021): serve às partes e às pessoas do casal

const SERIES: UsageSeries[] = [
  { key: "a", label: "Ana", dotClass: "bg-user-pink", percent: 60, spentCents: 300_000, toggleLabel: "Ana, 60%", tooltip: "Ana · 60%" },
  { key: "b", label: "Bruno", dotClass: "bg-user-green", percent: 40, spentCents: 100_000, toggleLabel: "Bruno, 40%", tooltip: "Bruno · 40%" },
];

function renderBar(props: Partial<React.ComponentProps<typeof SeriesUsageBar>> = {}) {
  const onToggle = vi.fn();
  renderWithI18n(
    <SeriesUsageBar
      series={SERIES}
      totalLimitCents={1_000_000}
      active={null}
      onToggle={onToggle}
      groupLabel="Pessoas"
      {...props}
    />,
  );
  return onToggle;
}

describe("SeriesUsageBar", () => {
  it("os trechos têm largura proporcional ao limite total", () => {
    renderBar();
    expect(parseFloat(screen.getByTestId("part-segment-a").style.width)).toBeCloseTo(30, 5);
    expect(parseFloat(screen.getByTestId("part-segment-b").style.width)).toBeCloseTo(10, 5);
  });

  it("acima do limite, a base vira o gasto e os trechos somam 100%", () => {
    renderBar({ totalLimitCents: 200_000 });
    const total = ["a", "b"].map((key) => parseFloat(screen.getByTestId(`part-segment-${key}`).style.width));
    expect(total[0] + total[1]).toBeCloseTo(100, 5);
    expect(total[0]).toBeCloseTo(75, 5);
  });

  it("a legenda tem um botão por série, com aria-pressed e alvo de 44 px", async () => {
    const onToggle = renderBar({ active: "b" });
    const group = screen.getByRole("group", { name: "Pessoas" });
    expect(group).toBeInTheDocument();
    const ana = screen.getByRole("button", { name: "Ana, 60%" });
    const bruno = screen.getByRole("button", { name: "Bruno, 40%" });
    expect(ana).toHaveAttribute("aria-pressed", "false");
    expect(bruno).toHaveAttribute("aria-pressed", "true");
    expect(ana).toHaveClass("min-h-11");
    expect(ana).toHaveTextContent("Ana60%");
    await userEvent.click(ana);
    expect(onToggle).toHaveBeenCalledWith("a");
  });

  it("a entrada extra (Juntos) fica pressionada sem série ativa e chama onToggle com a chave dela", async () => {
    const together = { key: "together", label: "Juntos", dotClass: "bg-couple-together", percent: 100, toggleLabel: "Juntos, 100%", tooltip: "Juntos", pressed: true };
    const onToggle = renderBar({ together });
    const button = screen.getByRole("button", { name: "Juntos, 100%" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveClass("min-h-11");
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledWith("together");
  });

  it("série sem gasto não tem trecho, mas continua na legenda", () => {
    renderBar({ series: [{ ...SERIES[0], spentCents: 0 }, SERIES[1]] });
    expect(screen.queryByTestId("part-segment-a")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ana, 60%" })).toBeInTheDocument();
  });
});
