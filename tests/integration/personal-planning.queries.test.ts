import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  createExpenseRow,
  createGoalRow,
  createIncomeRow,
  createPersonalPlanningRow,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";
import {
  getPersonalExpensesStep,
  getPersonalIncomeStep,
  getPersonalPlanningState,
  getPersonalReviewData,
} from "@/features/personal-planning/queries";

// Consultas do planejamento individual (feature 015, T027)

const OCTOBER = "2026-10-01";

describe("consultas do planejamento individual", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  describe("getPersonalPlanningState", () => {
    it("tudo falso sem linha", async () => {
      await expect(getPersonalPlanningState(users.userA, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        previousMonth: OCTOBER,
        incomeSaved: false,
        expensesSaved: false,
        confirmed: false,
      });
    });

    it("carimbos como booleanos, só do próprio usuário", async () => {
      await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true });
      await createPersonalPlanningRow(users.userB, TEST_MONTH, { confirmed: true });
      await expect(getPersonalPlanningState(users.userA, TEST_MONTH)).resolves.toMatchObject({
        incomeSaved: true,
        expensesSaved: false,
        confirmed: false,
      });
    });
  });

  describe("getPersonalIncomeStep", () => {
    it("ganhos do mês e do mês anterior, mais a divisão do mês", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await createIncomeRow(users.userA, { name: "Salário de outubro", amountCents: 400_000, month: OCTOBER, planned: false });
      await createIncomeRow(users.userB, { name: "De B", amountCents: 1, planned: false });
      await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 20 });

      await expect(getPersonalIncomeStep(users.userA, TEST_MONTH)).resolves.toEqual({
        incomes: [{ name: "Salário", amountCents: 500_000 }],
        previousIncomes: [{ name: "Salário de outubro", amountCents: 400_000 }],
        presentPercentage: 70,
        freePercentage: 20,
      });
    });

    it("sem divisão gravada, vale o padrão de uma conta nova", async () => {
      await expect(getPersonalIncomeStep(users.userA, TEST_MONTH)).resolves.toMatchObject({
        incomes: [],
        presentPercentage: 50,
        freePercentage: 0,
      });
    });
  });

  describe("getPersonalExpensesStep", () => {
    it("separa essenciais e livres por parte, traz as metas e as listas do mês anterior", async () => {
      await createExpenseRow(users.userA, { name: "Aluguel", amountCents: 200_000, categoryId, part: "essentials" });
      await createExpenseRow(users.userA, { name: "Cinema", amountCents: 50_000, categoryId, part: "free" });
      await createGoalRow(users.userA, { name: "Viagem", amountCents: 100_000 });
      await createExpenseRow(users.userA, { name: "Aluguel de outubro", amountCents: 1, categoryId, month: OCTOBER });
      await createExpenseRow(users.userB, { name: "De B", amountCents: 1, categoryId });

      const step = await getPersonalExpensesStep(users.userA, TEST_MONTH);
      expect(step.current.essentials.map((item) => item.name)).toEqual(["Aluguel"]);
      expect(step.current.free.map((item) => item.name)).toEqual(["Cinema"]);
      expect(step.current.goals).toEqual([
        { name: "Viagem", amountCents: 100_000, categoryId: null, categoryName: null },
      ]);
      expect(step.previous.essentials.map((item) => item.name)).toEqual(["Aluguel de outubro"]);
      expect(step.categories.length).toBeGreaterThan(0);
    });
  });

  describe("getPersonalReviewData", () => {
    it("calcula os números da Revisão a partir do banco (exemplo do quickstart)", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 20 });
      await createExpenseRow(users.userA, { name: "Aluguel", amountCents: 200_000, categoryId, part: "essentials" });
      await createExpenseRow(users.userA, { name: "Cinema", amountCents: 50_000, categoryId, part: "free" });
      await createGoalRow(users.userA, { name: "Viagem", amountCents: 100_000 });

      const data = await getPersonalReviewData(users.userA, TEST_MONTH);
      expect(data).toMatchObject({
        revenueCents: 500_000,
        presentPercentage: 70,
        freePercentage: 20,
        essentialsCents: 200_000,
        freeCents: 50_000,
        goalsCents: 100_000,
      });
      expect(data.review.present).toEqual({
        reservedCents: 350_000,
        plannedCents: 250_000,
        remainingCents: 100_000,
        excessCents: 0,
      });
      expect(data.review.future).toMatchObject({ reservedCents: 150_000, plannedCents: 100_000 });
    });
  });

  it("não vaza dados de outro usuário", async () => {
    await createIncomeRow(users.userB, { name: "De B", amountCents: 999, planned: false });
    expect((await prisma.income.count({ where: { userId: users.userB } }))).toBe(1);
    const step = await getPersonalIncomeStep(users.userA, TEST_MONTH);
    expect(step.incomes).toEqual([]);
  });
});
