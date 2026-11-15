import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  return {
    ...actual,
    ComposedChart: ({ children }: { children: ReactNode }) => <div data-testid="chart">{children}</div>,
    Area: () => null,
    Line: () => null,
    ReferenceLine: () => null,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
  };
});

import { CoupleHomeView } from "@/features/couple-home/components/couple-home-view";
import type { CoupleHomeMonthData } from "@/features/couple-home/queries";
import { renderWithI18n } from "../../setup/i18n";

// Aba Casal no mês (feature 014): avisos, painel e estados

const ANA = { userId: "a", firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600_000 } as const;
const BRUNO = { userId: "b", firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400_000 } as const;

function makeData(overrides: Partial<CoupleHomeMonthData> = {}): CoupleHomeMonthData {
  return {
    month: "2026-11-01",
    status: "open",
    people: [ANA, BRUNO],
    togetherLimitCents: 1_000_000,
    expenses: [
      { userId: "a", amountCents: 590_000, spentOn: "2026-11-05", part: "essentials" },
      { userId: "b", amountCents: 455_000, spentOn: "2026-11-06", part: "free" },
    ],
    ...overrides,
  };
}

describe("CoupleHomeView — avisos (US2)", () => {
  it("avisa quem passou do limite e ninguém mais", () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Bruno gastou R$ 550,00 além do planejado.");
    expect(status).not.toHaveTextContent("Ana gastou");
  });

  it("o aviso continua com o filtro em outra pessoa", async () => {
    renderWithI18n(<CoupleHomeView data={makeData()} today="2026-11-13" />);
    await userEvent.click(screen.getByRole("button", { name: /^Ana,/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Bruno gastou R$ 550,00 além do planejado.");
  });

  it("gasto igual ao limite não gera aviso", () => {
    const data = makeData({
      expenses: [
        { userId: "a", amountCents: 600_000, spentOn: "2026-11-05", part: "essentials" },
        { userId: "b", amountCents: 400_000, spentOn: "2026-11-06", part: "free" },
      ],
    });
    renderWithI18n(<CoupleHomeView data={data} today="2026-11-13" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
