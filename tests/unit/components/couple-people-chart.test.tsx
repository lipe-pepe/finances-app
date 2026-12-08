import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

// O jsdom não mede layout, então o Recharts não desenha os traços; os componentes de série
// viram marcadores simples para conferir o que é desenhado
vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: (props: { dataKey?: string }) => <div data-testid="area" data-key={props.dataKey} />,
    Line: (props: { dataKey?: string }) => <div data-testid="line" data-key={props.dataKey} />,
    ReferenceLine: (props: { y?: number }) => <div data-testid="limit" data-y={props.y} />,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

import { CouplePeopleChart } from "@/features/couple-home/components/couple-people-chart";
import { renderWithI18n } from "../../setup/i18n";

// Gráfico por pessoa, compartilhado pela Home do casal e pelo Controle do casal (feature 017, R4)

const PEOPLE = [
  { userId: "ana", firstName: "Ana", color: "pink" as const, limitCents: 600_000 },
  { userId: "bruno", firstName: "Bruno", color: "green" as const, limitCents: 400_000 },
];
const EXPENSES = [
  { userId: "ana", amountCents: 120_000, spentOn: "2026-11-08" },
  { userId: "bruno", amountCents: 30_000, spentOn: "2026-11-03" },
];
const BASE = {
  people: PEOPLE,
  togetherLimitCents: 1_000_000,
  expenses: EXPENSES,
  endDate: "2026-11-09",
  monthLabel: "Novembro de 2026",
};

/** Linhas das séries, sem as de contorno que vão por baixo (feature 024). */
const seriesLines = () =>
  screen.getAllByTestId("line").filter((line, index, all) => line.dataset.key !== all[index + 1]?.dataset.key);

describe("CouplePeopleChart", () => {
  it("uma série por pessoa, com nome e limite, mais Juntos com o limite do casal", () => {
    renderWithI18n(<CouplePeopleChart {...BASE} activeUserId={null} />);
    expect(seriesLines().map((line) => line.dataset.key)).toEqual(["ana", "bruno", "together"]);
    expect(screen.getByTestId("chart-legend-ana")).toHaveTextContent("Ana");
    expect(screen.getByTestId("chart-legend-ana")).toHaveTextContent("Limite R$ 6.000,00");
    expect(screen.getByTestId("chart-legend-bruno")).toHaveTextContent("Limite R$ 4.000,00");
    expect(screen.getByTestId("chart-legend-together")).toHaveTextContent("Juntos");
    expect(screen.getByTestId("chart-legend-together")).toHaveTextContent("Limite R$ 10.000,00");
  });

  it("com activeUserId, só a pessoa", () => {
    renderWithI18n(<CouplePeopleChart {...BASE} activeUserId="bruno" />);
    expect(screen.queryByTestId("chart-legend-ana")).not.toBeInTheDocument();
    expect(screen.queryByTestId("chart-legend-together")).not.toBeInTheDocument();
    expect(screen.getByTestId("chart-legend-bruno")).toHaveTextContent("Bruno");
  });

  it("o resumo em texto traz o gasto acumulado de cada um", () => {
    renderWithI18n(<CouplePeopleChart {...BASE} activeUserId={null} />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/Ana: gasto acumulado de R\$ 1\.200,00 de um limite de R\$ 6\.000,00/);
  });
});
