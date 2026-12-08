import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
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
    ReferenceLine: (props: { y?: number; stroke?: string; strokeDasharray?: string }) => (
      <div data-testid="limit" data-y={props.y} data-stroke={props.stroke} data-dash={props.strokeDasharray} />
    ),
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

import { SeriesChart, type ChartSeries } from "@/features/control/components/series-chart";
import { renderWithI18n } from "../../setup/i18n";

// Gráfico genérico por série (feature 014, T021)

const POINTS = [
  { day: 1, a: 0, b: 0 },
  { day: 2, a: 1000, b: 500 },
  { day: 3, a: null, b: null },
];
const SERIES: ChartSeries[] = [
  { key: "a", label: "Ana", stroke: "var(--user-pink)", borderClass: "border-user-pink", limitCents: 600_000, summary: "Ana: gasto acumulado de R$ 10,00 de um limite de R$ 6.000,00." },
  { key: "b", label: "Bruno", stroke: "var(--user-green)", borderClass: "border-user-green", limitCents: 400_000, summary: "Bruno: gasto acumulado de R$ 5,00 de um limite de R$ 4.000,00." },
];

describe("SeriesChart", () => {
  it("desenha uma linha e um limite tracejado por série, na cor da série", () => {
    renderWithI18n(<SeriesChart points={POINTS} series={SERIES} monthLabel="Novembro de 2026" />);
    const lines = screen.getAllByTestId("line");
    expect(lines.map((line) => line.dataset.key)).toEqual(["a", "b"]);
    expect(lines[0]).toHaveAttribute("data-stroke", "var(--user-pink)");
    const limits = screen.getAllByTestId("limit");
    expect(limits.map((limit) => limit.dataset.y)).toEqual(["600000", "400000"]);
    expect(limits.every((limit) => limit.dataset.dash === "6 5")).toBe(true);
    expect(screen.queryByTestId("area")).not.toBeInTheDocument();
  });

  it("com uma série só, desenha uma área", () => {
    renderWithI18n(<SeriesChart points={POINTS} series={[SERIES[1]]} monthLabel="Novembro de 2026" />);
    expect(screen.getByTestId("area")).toHaveAttribute("data-key", "b");
    expect(screen.queryByTestId("line")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("limit")).toHaveLength(1);
  });

  it("a legenda mostra nome e limite de cada série, e o resumo em texto as descreve", () => {
    renderWithI18n(<SeriesChart points={POINTS} series={SERIES} monthLabel="Novembro de 2026" />);
    expect(screen.getByTestId("chart-legend-a")).toHaveTextContent("Ana");
    expect(screen.getByTestId("chart-legend-a")).toHaveTextContent("Limite R$ 6.000,00");
    expect(screen.getByTestId("chart-legend-b")).toHaveTextContent("Limite R$ 4.000,00");
    const figure = screen.getByRole("img");
    const caption = document.getElementById(figure.getAttribute("aria-labelledby") ?? "");
    expect(caption).toHaveClass("sr-only");
    expect(caption).toHaveTextContent("Novembro de 2026. Ana: gasto acumulado de R$ 10,00");
    expect(caption).toHaveTextContent("Bruno: gasto acumulado de R$ 5,00");
  });

  it("com contorno, desenha a linha de baixo, fora da legenda (feature 024)", () => {
    const series = [{ ...SERIES[0], edgeStroke: "var(--user-pink-edge)" }, SERIES[1]];
    renderWithI18n(<SeriesChart points={POINTS} series={series} monthLabel="Novembro de 2026" />);
    const strokes = screen.getAllByTestId("line").map((line) => line.dataset.stroke);
    expect(strokes).toEqual(["var(--user-pink-edge)", "var(--user-pink)", "var(--user-green)"]);
    expect(screen.getAllByTestId("limit")).toHaveLength(3);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
