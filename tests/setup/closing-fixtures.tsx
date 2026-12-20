import type { ReactNode } from "react";
import type { CoupleMonthControl } from "@/features/couple-control/queries";
import type { HomeMonthData } from "@/features/home/queries";
import type { CoupleControlPerson } from "@/lib/couple-control";

// Dados e mocks compartilhados pelos testes do Fechamento do mês (feature 025).

/** Recharts não desenha em jsdom: substitui os blocos do gráfico por elementos simples. */
export async function rechartsMock(importOriginal: () => Promise<typeof import("recharts")>) {
  const actual = await importOriginal();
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
}

export const CATEGORY_FOOD = { id: "0b6f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59", name: "Alimentação" };
export const CATEGORY_HOME = { id: "1c7a0c9f-4a8f-4dab-8e66-7a2e3d4c5b6a", name: "Moradia" };
export const CATEGORIES = [CATEGORY_FOOD, CATEGORY_HOME];

export const ANA: CoupleControlPerson = {
  userId: "a",
  firstName: "Ana",
  color: "pink",
  isMe: true,
  percent: 60,
  limitCents: 180_000,
};
export const BRUNO: CoupleControlPerson = {
  userId: "b",
  firstName: "Bruno",
  color: "green",
  isMe: false,
  percent: 40,
  limitCents: 120_000,
};

type ExpenseSeed = {
  id: string;
  name: string;
  amountCents: number;
  category?: typeof CATEGORY_FOOD;
  spentOn: string;
  part: "essentials" | "free";
  paidBy: "a" | "b";
};

export function coupleExpense(seed: ExpenseSeed): CoupleMonthControl["expenses"][number] {
  const category = seed.category ?? CATEGORY_FOOD;
  return {
    id: seed.id,
    name: seed.name,
    amountCents: seed.amountCents,
    categoryId: category.id,
    categoryName: category.name,
    spentOn: seed.spentOn,
    part: seed.part,
    source: "couple",
    paidByUserId: seed.paidBy,
  };
}

/**
 * Casal 60/40, planejado R$ 3.000,00 (Ana R$ 1.800,00, Bruno R$ 1.200,00). Bruno pagou R$ 2.500,00 e
 * Ana R$ 500,00: só Bruno passou da parte (R$ 1.300,00 além) → Ana deve R$ 780,00 a Bruno.
 */
export function coupleControl(overrides: Partial<CoupleMonthControl> = {}): CoupleMonthControl {
  return {
    month: "2026-10-01",
    categories: CATEGORIES,
    people: [ANA, BRUNO],
    expenses: [
      coupleExpense({ id: "e3", name: "Cinema", amountCents: 50_000, spentOn: "2026-10-20", part: "free", paidBy: "b" }),
      coupleExpense({ id: "e2", name: "Mercado", amountCents: 50_000, spentOn: "2026-10-12", part: "essentials", paidBy: "a" }),
      coupleExpense({ id: "e1", name: "Aluguel", amountCents: 200_000, category: CATEGORY_HOME, spentOn: "2026-10-05", part: "essentials", paidBy: "b" }),
    ],
    presentLimitCents: 300_000,
    partLimitCents: { essentials: 200_000, free: 100_000 },
    partPercentages: { essentials: 67, free: 33 },
    ...overrides,
  };
}

// Os gastos vêm do mais recente ao mais antigo, como nas consultas
/** Mês fechado da aba Individual: planejado R$ 3.000,00, com gastos em duas categorias e partes. */
export function individualClosed(overrides: Partial<HomeMonthData> = {}): HomeMonthData {
  return {
    month: "2026-10-01",
    status: "closed",
    limits: {
      month: "2026-10-01",
      hasPlanning: true,
      revenueCents: 500_000,
      presentPercentage: 60,
      partPercentages: { essentials: 40, free: 20 },
      presentLimitCents: 300_000,
      partLimitCents: { essentials: 200_000, free: 100_000 },
    },
    actualExpenses: [
      { id: "i3", name: "Cinema", amountCents: 20_000, categoryId: CATEGORY_FOOD.id, categoryName: "Alimentação", spentOn: "2026-10-20", part: "free", source: "personal" },
      { id: "i2", name: "Mercado", amountCents: 40_000, categoryId: CATEGORY_FOOD.id, categoryName: "Alimentação", spentOn: "2026-10-12", part: "essentials", source: "personal" },
      { id: "i1", name: "Aluguel", amountCents: 150_000, categoryId: CATEGORY_HOME.id, categoryName: "Moradia", spentOn: "2026-10-05", part: "essentials", source: "personal" },
    ],
    ...overrides,
  };
}

