import { describe, expect, it } from "vitest";
import {
  coupleExpenseItemSchema,
  couplePlannedItemCreateSchema,
  coupleGoalItemSchema,
  expensesStepSchema,
  incomeStepSchema,
  itemFormSchema,
  plannedItemSchema,
} from "@/features/couple-planning/schemas";
import { MAX_AMOUNT_CENTS } from "@/lib/money";

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const CATEGORY = "33333333-3333-4333-8333-333333333333";
const MONTH = "2026-11-01";

describe("plannedItemSchema", () => {
  it("aceita nome e valor em centavos", () => {
    expect(plannedItemSchema.safeParse({ name: "  Salário ", amountCents: 100 }).data).toEqual({
      name: "Salário",
      amountCents: 100,
    });
  });
  it("recusa nome vazio, valor zero, fracionado ou acima do máximo", () => {
    expect(plannedItemSchema.safeParse({ name: "  ", amountCents: 100 }).success).toBe(false);
    expect(plannedItemSchema.safeParse({ name: "A".repeat(101), amountCents: 100 }).success).toBe(false);
    expect(plannedItemSchema.safeParse({ name: "A", amountCents: 0 }).success).toBe(false);
    expect(plannedItemSchema.safeParse({ name: "A", amountCents: 1.5 }).success).toBe(false);
    expect(plannedItemSchema.safeParse({ name: "A", amountCents: MAX_AMOUNT_CENTS + 1 }).success).toBe(false);
    expect(plannedItemSchema.safeParse({ name: "A", amountCents: MAX_AMOUNT_CENTS }).success).toBe(true);
  });
});

describe("itens de gasto e de meta", () => {
  it("o gasto exige categoria uuid", () => {
    expect(coupleExpenseItemSchema.safeParse({ name: "A", amountCents: 1, categoryId: CATEGORY }).success).toBe(true);
    expect(coupleExpenseItemSchema.safeParse({ name: "A", amountCents: 1, categoryId: "" }).success).toBe(false);
    expect(coupleExpenseItemSchema.safeParse({ name: "A", amountCents: 1 }).success).toBe(false);
  });
  it("a meta aceita categoria uuid ou null", () => {
    expect(coupleGoalItemSchema.safeParse({ name: "A", amountCents: 1, categoryId: null }).success).toBe(true);
    expect(coupleGoalItemSchema.safeParse({ name: "A", amountCents: 1, categoryId: CATEGORY }).success).toBe(true);
    expect(coupleGoalItemSchema.safeParse({ name: "A", amountCents: 1, categoryId: "x" }).success).toBe(false);
  });
});

describe("incomeStepSchema", () => {
  const valid = {
    month: MONTH,
    people: [
      { userId: USER_A, incomes: [{ name: "Salário", amountCents: 900_000 }] },
      { userId: USER_B, incomes: [] },
    ],
  };

  it("aceita duas pessoas com ao menos uma renda no total", () => {
    expect(incomeStepSchema.safeParse(valid).success).toBe(true);
  });
  it("recusa soma total 0 com a mensagem no campo incomes", () => {
    const result = incomeStepSchema.safeParse({
      month: MONTH,
      people: [
        { userId: USER_A, incomes: [] },
        { userId: USER_B, incomes: [] },
      ],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === "incomes");
      expect(issue?.message).toBe("couplePlanning.errors.incomeRequired");
    }
  });
  it("exige exatamente duas pessoas, mês no formato YYYY-MM-01 e até 100 itens por pessoa", () => {
    expect(incomeStepSchema.safeParse({ ...valid, people: [valid.people[0]] }).success).toBe(false);
    expect(incomeStepSchema.safeParse({ ...valid, month: "2026-11-13" }).success).toBe(false);
    const many = Array.from({ length: 101 }, () => ({ name: "A", amountCents: 1 }));
    expect(
      incomeStepSchema.safeParse({ ...valid, people: [{ userId: USER_A, incomes: many }, valid.people[1]] }).success,
    ).toBe(false);
  });
  it("recusa userId que não é uuid", () => {
    expect(
      incomeStepSchema.safeParse({ ...valid, people: [{ userId: "x", incomes: valid.people[0].incomes }, valid.people[1]] })
        .success,
    ).toBe(false);
  });
});

describe("expensesStepSchema", () => {
  it("aceita listas vazias", () => {
    expect(expensesStepSchema.safeParse({ month: MONTH, essentials: [], free: [], goals: [] }).success).toBe(true);
  });
  it("valida cada grupo e limita a 100 itens", () => {
    const item = { name: "A", amountCents: 1, categoryId: CATEGORY };
    expect(
      expensesStepSchema.safeParse({ month: MONTH, essentials: [item], free: [item], goals: [{ ...item, categoryId: null }] })
        .success,
    ).toBe(true);
    expect(
      expensesStepSchema.safeParse({ month: MONTH, essentials: Array(101).fill(item), free: [], goals: [] }).success,
    ).toBe(false);
    expect(
      expensesStepSchema.safeParse({ month: MONTH, essentials: [{ ...item, categoryId: null }], free: [], goals: [] })
        .success,
    ).toBe(false);
  });
});

describe("itemFormSchema", () => {
  it("converte o texto do valor conforme o idioma", () => {
    expect(itemFormSchema("pt-BR").safeParse({ name: "A", amount: "1.234,56" }).data).toEqual({
      name: "A",
      amount: 123_456,
    });
    expect(itemFormSchema("en-US").safeParse({ name: "A", amount: "1,234.56" }).data).toEqual({
      name: "A",
      amount: 123_456,
    });
    expect(itemFormSchema("pt-BR").safeParse({ name: "A", amount: "0" }).success).toBe(false);
  });
});

describe("listItemId no item de gasto (feature 021, T029)", () => {
  const WISH = "44444444-4444-4444-8444-444444444444";
  const item = { name: "Camisa", amountCents: 12000, categoryId: CATEGORY };

  it("o item aceita listItemId uuid, null ou sem o campo", () => {
    expect(coupleExpenseItemSchema.safeParse({ ...item, listItemId: WISH }).success).toBe(true);
    expect(coupleExpenseItemSchema.safeParse({ ...item, listItemId: null }).success).toBe(true);
    expect(coupleExpenseItemSchema.safeParse(item).success).toBe(true);
  });

  it("o item recusa listItemId inválido", () => {
    expect(coupleExpenseItemSchema.safeParse({ ...item, listItemId: "x" }).success).toBe(false);
  });

  it("a etapa aceita listItemId nos essenciais e nos livres (feature 023)", () => {
    const base = { month: MONTH, essentials: [], free: [], goals: [] };
    expect(expensesStepSchema.safeParse({ ...base, free: [{ ...item, listItemId: WISH }] }).success).toBe(true);
    expect(expensesStepSchema.safeParse({ ...base, essentials: [{ ...item, listItemId: WISH }] }).success).toBe(true);
    // Em grupos diferentes passa no schema; a action recusa pelo tipo
    const both = { ...base, essentials: [{ ...item, listItemId: WISH }], free: [{ ...item, listItemId: WISH }] };
    expect(expensesStepSchema.safeParse(both).success).toBe(true);
    const repeated = { ...base, essentials: [{ ...item, listItemId: WISH }, { ...item, listItemId: WISH }] };
    expect(expensesStepSchema.safeParse(repeated).success).toBe(false);
  });

  it("a etapa recusa o mesmo listItemId repetido em free", () => {
    const result = expensesStepSchema.safeParse({
      month: MONTH,
      essentials: [],
      free: [
        { ...item, listItemId: WISH },
        { ...item, listItemId: WISH },
      ],
      goals: [],
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["free"]);
  });
});

describe("metas vindas da Lista de Metas (feature 023)", () => {
  const ITEM = "44444444-4444-4444-8444-444444444444";
  const goal = { name: "Apartamento", amountCents: 150_000, categoryId: null };
  const step = (goals: object[]) =>
    expensesStepSchema.safeParse({ month: MONTH, essentials: [], free: [], goals }).success;

  it("aceita origem e total, e total sem origem", () => {
    expect(step([{ ...goal, listItemId: ITEM, listItemTotalCents: 30_000_000 }])).toBe(true);
    expect(step([{ ...goal, listItemId: null, listItemTotalCents: 30_000_000 }])).toBe(true);
  });

  it("recusa total zero ou acima do máximo e origem repetida", () => {
    expect(step([{ ...goal, listItemTotalCents: 0 }])).toBe(false);
    expect(step([{ ...goal, listItemTotalCents: 100_000_000_000 }])).toBe(false);
    expect(step([{ ...goal, listItemId: ITEM }, { ...goal, listItemId: ITEM }])).toBe(false);
  });

  it("na página do casal, listItemId só é aceito nas metas", () => {
    const base = { month: MONTH, ...goal, categoryId: CATEGORY, listItemId: ITEM };
    expect(couplePlannedItemCreateSchema.safeParse({ ...base, group: "goals" }).success).toBe(true);
    expect(couplePlannedItemCreateSchema.safeParse({ ...base, group: "free" }).success).toBe(false);
  });
});
