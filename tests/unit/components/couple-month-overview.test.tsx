import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: (props: { dataKey?: string; stroke?: string }) => (
      <div data-testid="area" data-key={props.dataKey} data-stroke={props.stroke} />
    ),
    Line: (props: { dataKey?: string; stroke?: string }) => (
      <div data-testid="line" data-key={props.dataKey} data-stroke={props.stroke} />
    ),
    ReferenceLine: () => null,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

import { CoupleMonthOverview } from "@/features/couple-home/components/couple-month-overview";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { renderWithI18n } from "../../setup/i18n";

// Painel do mês do casal (feature 014, T022): exemplo do design, rendas 9.000/6.000

const ANA = { userId: "a", firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600_000 } as const;
const BRUNO = { userId: "b", firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400_000 } as const;

const DATA: CoupleHomeMonthData = {
  month: "2026-11-01",
  status: "open",
  people: [ANA, BRUNO],
  togetherLimitCents: 1_000_000,
  personalPlanningPending: false,
  expenses: [
    { userId: "a", amountCents: 590_000, spentOn: "2026-11-05", part: "essentials" },
    { userId: "b", amountCents: 455_000, spentOn: "2026-11-06", part: "free" },
  ],
};

function Harness() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <CoupleMonthOverview
      data={DATA}
      endDate="2026-11-13"
      monthLabel="Novembro de 2026"
      activeUserId={active}
      onSelect={setActive}
    />
  );
}

function summaryValue(label: string) {
  const term = screen.getAllByText(label, { selector: "dt" })[0];
  return term.parentElement?.querySelector("dd")?.textContent;
}

/** Linhas das séries, sem as de contorno que vão por baixo (feature 024). */
const seriesLines = () =>
  screen.getAllByTestId("line").filter((line, index, all) => line.dataset.key !== all[index + 1]?.dataset.key);

describe("CoupleMonthOverview", () => {
  it("a legenda mostra as pessoas com as porcentagens, sempre com o nome, sem o botão Juntos (feature 022, FR-010)", () => {
    renderWithI18n(<Harness />);
    const group = screen.getByRole("group", { name: "Pessoas do casal" });
    expect(group).toHaveTextContent("Ana60%");
    expect(group).toHaveTextContent("Bruno40%");
    expect(within(group).queryByRole("button", { name: /^Juntos,/ })).not.toBeInTheDocument();
  });

  it("sem filtro, o resumo é o de Juntos e nenhuma pessoa fica pressionada (FR-011)", () => {
    renderWithI18n(<Harness />);
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 10.450,00");
    for (const button of within(screen.getByRole("group", { name: "Pessoas do casal" })).getAllByRole("button")) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
    expect(seriesLines().map((line) => line.dataset.key)).toEqual(["a", "b", "together"]);
  });

  it("tocar em Bruno mostra o limite e o gasto dele e o excesso; tocar de novo volta ao casal", async () => {
    renderWithI18n(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    expect(screen.getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "true");
    expect(summaryValue("Limite")).toBe("R$ 4.000,00");
    expect(summaryValue("Gasto")).toBe("R$ 4.550,00");
    expect(screen.getByText("Acima do limite em R$ 550,00")).toBeInTheDocument();
    expect(screen.getByTestId("area")).toHaveAttribute("data-key", "b");

    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    expect(summaryValue("Limite")).toBe("R$ 10.000,00");
  });

  it("tocar na outra pessoa troca a seleção (FR-011)", async () => {
    renderWithI18n(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: /^Ana,/ }));
    expect(summaryValue("Limite")).toBe("R$ 6.000,00");
    await userEvent.click(screen.getByRole("button", { name: /^Bruno,/ }));
    expect(summaryValue("Limite")).toBe("R$ 4.000,00");
    expect(screen.getByRole("button", { name: /^Ana,/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /^Bruno,/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("as cores vêm dos tokens da pessoa e a curva Juntos do token neutro", () => {
    renderWithI18n(<Harness />);
    const group = screen.getByRole("group", { name: "Pessoas do casal" });
    expect(group.querySelector(".bg-user-pink")).not.toBeNull();
    expect(group.querySelector(".bg-user-green")).not.toBeNull();
    const lines = seriesLines();
    expect(lines.map((line) => line.dataset.stroke)).toEqual([
      "var(--user-pink)",
      "var(--user-green)",
      "var(--couple-together)",
    ]);
    expect(within(group).getAllByRole("button")).toHaveLength(2);
  });
});
