import { describe, expect, it } from "vitest";
import {
  confirmPersonalPlanningSchema,
  personalExpensesStepSchema,
  personalIncomeStepSchema,
} from "@/features/personal-planning/schemas";

const CATEGORY = "11111111-1111-4111-8111-111111111111";
const MONTH = "2026-11-01";

const validIncome = {
  month: MONTH,
  incomes: [{ name: "Salário", amountCents: 500000 }],
  presentPercentage: 70,
  freePercentage: 20,
};

function messages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe("personalIncomeStepSchema", () => {
  it("aceita ganhos e a divisão válidos", () => {
    expect(personalIncomeStepSchema.safeParse(validIncome).success).toBe(true);
  });

  it("exige ao menos um ganho", () => {
    const result = personalIncomeStepSchema.safeParse({ ...validIncome, incomes: [] });
    expect(messages(result)).toContain("personalPlanning.errors.incomeRequired");
  });

  it("recusa mais de 100 ganhos", () => {
    const incomes = Array.from({ length: 101 }, () => ({ name: "x", amountCents: 1 }));
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, incomes }).success).toBe(false);
  });

  it("recusa porcentagens fora de 0–100 ou não inteiras", () => {
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, presentPercentage: 101 }).success).toBe(false);
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, presentPercentage: -1 }).success).toBe(false);
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, presentPercentage: 70.5 }).success).toBe(false);
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, freePercentage: -1 }).success).toBe(false);
  });

  it("recusa Livre acima do Momento Presente", () => {
    const result = personalIncomeStepSchema.safeParse({ ...validIncome, presentPercentage: 30, freePercentage: 40 });
    expect(messages(result)).toContain("validation.presentSplitExceeded");
  });

  it("recusa ganho com valor zero ou nome vazio", () => {
    expect(
      personalIncomeStepSchema.safeParse({ ...validIncome, incomes: [{ name: "Salário", amountCents: 0 }] }).success,
    ).toBe(false);
    expect(
      personalIncomeStepSchema.safeParse({ ...validIncome, incomes: [{ name: "", amountCents: 100 }] }).success,
    ).toBe(false);
  });

  it("recusa mês que não seja o dia 1", () => {
    expect(personalIncomeStepSchema.safeParse({ ...validIncome, month: "2026-11-15" }).success).toBe(false);
  });
});

describe("personalExpensesStepSchema", () => {
  it("aceita listas vazias", () => {
    expect(
      personalExpensesStepSchema.safeParse({ month: MONTH, essentials: [], free: [], goals: [] }).success,
    ).toBe(true);
  });

  it("exige categoria em essenciais e livres, mas não em metas", () => {
    const item = { name: "Aluguel", amountCents: 100000 };
    const ok = personalExpensesStepSchema.safeParse({
      month: MONTH,
      essentials: [{ ...item, categoryId: CATEGORY }],
      free: [{ ...item, categoryId: CATEGORY }],
      goals: [{ name: "Viagem", amountCents: 5000, categoryId: null }],
    });
    expect(ok.success).toBe(true);

    expect(
      personalExpensesStepSchema.safeParse({
        month: MONTH,
        essentials: [{ ...item, categoryId: "" }],
        free: [],
        goals: [],
      }).success,
    ).toBe(false);
    expect(
      personalExpensesStepSchema.safeParse({
        month: MONTH,
        essentials: [],
        free: [{ ...item, categoryId: null }],
        goals: [],
      }).success,
    ).toBe(false);
  });

  it("recusa mais de 100 itens por lista", () => {
    const goals = Array.from({ length: 101 }, () => ({ name: "x", amountCents: 1, categoryId: null }));
    expect(personalExpensesStepSchema.safeParse({ month: MONTH, essentials: [], free: [], goals }).success).toBe(false);
  });
});

describe("confirmPersonalPlanningSchema", () => {
  it("aceita só o mês", () => {
    expect(confirmPersonalPlanningSchema.safeParse({ month: MONTH }).success).toBe(true);
    expect(confirmPersonalPlanningSchema.safeParse({ month: "2026-13-01" }).success).toBe(false);
  });
});

describe("listItemId na etapa de gastos individual (feature 021, T029)", () => {
  const WISH = "44444444-4444-4444-8444-444444444444";
  const item = { name: "Camisa", amountCents: 12000, categoryId: CATEGORY };
  const base = { month: MONTH, essentials: [], free: [], goals: [] };

  it("aceita listItemId em free, null ou sem o campo", () => {
    expect(personalExpensesStepSchema.safeParse({ ...base, free: [{ ...item, listItemId: WISH }] }).success).toBe(true);
    expect(personalExpensesStepSchema.safeParse({ ...base, free: [{ ...item, listItemId: null }] }).success).toBe(true);
    expect(personalExpensesStepSchema.safeParse({ ...base, free: [item] }).success).toBe(true);
  });

  it("recusa listItemId inválido", () => {
    expect(personalExpensesStepSchema.safeParse({ ...base, free: [{ ...item, listItemId: "x" }] }).success).toBe(false);
  });

  it("aceita listItemId em essentials (feature 023) e em metas, com o total", () => {
    expect(personalExpensesStepSchema.safeParse({ ...base, essentials: [{ ...item, listItemId: WISH }] }).success).toBe(true);
    const goal = { ...item, categoryId: null, listItemId: WISH, listItemTotalCents: 30_000_000 };
    expect(personalExpensesStepSchema.safeParse({ ...base, goals: [goal] }).data?.goals[0]).toMatchObject(goal);
  });

  it("recusa o mesmo listItemId repetido em free", () => {
    const result = personalExpensesStepSchema.safeParse({
      ...base,
      free: [
        { ...item, listItemId: WISH },
        { ...item, listItemId: WISH },
      ],
    });
    expect(messages(result)).toContain("validation.idInvalid");
  });
});
