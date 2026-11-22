import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
  createIncomeRow,
  createPersonalPlanningRow,
  createExpenseRow,
  createGoalRow,
  setAllocation,
} from "../setup/db";
import { getMonthLimits, getPlanningData, getPlanningMonths } from "@/features/planning/queries";

describe("getPlanningData", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("usa 50% quando o usuário nunca ajustou a divisão e retorna listas vazias", async () => {
    const data = await getPlanningData(users.userA, TEST_MONTH);
    expect(data.essentialPercentage).toBe(50);
    expect(data.freePercentage).toBe(0);
    expect(data.incomes).toEqual([]);
    expect(data.revenueCents).toBe(0);
    expect(data.expensesTotalCents).toBe(0);
    expect(data.goalsTotalCents).toBe(0);
  });

  it("retorna somente os dados do usuário informado, com somas exatas ao centavo", async () => {
    const category = await getAnyCategory();
    await prisma.income.createMany({
      data: [
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "5000.00" },
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Freelance", amount: "1250.50" },
        { month: TEST_MONTH_DATE, userId: users.userB, name: "Salário de B", amount: "9999.99" },
      ],
    });
    await prisma.expense.createMany({
      data: [
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Aluguel", amount: "1500.00", categoryId: category.id },
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Mercado", amount: "450.75", categoryId: category.id, part: "free" },
        { month: TEST_MONTH_DATE, userId: users.userB, name: "Gasto de B", amount: "10.00", categoryId: category.id },
      ],
    });
    await prisma.goal.createMany({
      data: [
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Viagem", amount: "500.00" },
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Curso", amount: "300.00", categoryId: category.id },
        { month: TEST_MONTH_DATE, userId: users.userB, name: "Meta de B", amount: "1.00" },
      ],
    });
    await prisma.allocation.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, essentialPercentage: 70, freePercentage: 3 },
    });
    await prisma.allocation.create({ data: { month: TEST_MONTH_DATE, userId: users.userB, essentialPercentage: 20 } });

    const data = await getPlanningData(users.userA, TEST_MONTH);

    expect(data.essentialPercentage).toBe(70);
    expect(data.freePercentage).toBe(3);
    expect(data.incomes.map((income) => income.name)).toEqual(["Salário", "Freelance"]);
    expect(data.revenueCents).toBe(625050);
    expect(data.expenses.map((expense) => expense.name)).toEqual(["Aluguel", "Mercado"]);
    // Feature 006: gasto sem parte informada fica em Gastos Essenciais (FR-021)
    expect(data.expenses.map((expense) => expense.part)).toEqual(["essentials", "free"]);
    expect(data.expensesTotalCentsByPart).toEqual({ essentials: 150000, free: 45075 });
    expect(data.expenses[0].categoryName).toBe(category.name);
    expect(data.expensesTotalCents).toBe(195075);
    expect(data.goals.map((goal) => goal.name)).toEqual(["Viagem", "Curso"]);
    expect(data.goals[0].categoryId).toBeNull();
    expect(data.goalsTotalCents).toBe(80000);
  });

  it("retorna as categorias ordenadas por nome", async () => {
    const data = await getPlanningData(users.userA, TEST_MONTH);
    const names = data.categories.map((category) => category.name);
    expect(names.length).toBeGreaterThan(0);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
});

describe("planejamento por mês (feature 010)", () => {
  let users: TestUsers;
  const OCTOBER = "2026-10-01";
  const DECEMBER = "2026-12-01";

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("traz só os itens e a divisão do mês pedido (T007)", async () => {
    const category = await getAnyCategory();
    await createIncomeRow(users.userA, { name: "Salário de novembro", amountCents: 500000 });
    await createIncomeRow(users.userA, { name: "Salário de outubro", amountCents: 1, month: OCTOBER });
    await createExpenseRow(users.userA, {
      name: "Aluguel de outubro",
      amountCents: 1,
      categoryId: category.id,
      month: OCTOBER,
    });
    await createGoalRow(users.userA, { name: "Meta de outubro", amountCents: 1, month: OCTOBER });
    await setAllocation(users.userA, { essentialPercentage: 80, month: OCTOBER });

    const data = await getPlanningData(users.userA, TEST_MONTH);
    expect(data.month).toBe(TEST_MONTH);
    expect(data.hasPlanning).toBe(true);
    expect(data.incomes.map((income) => income.name)).toEqual(["Salário de novembro"]);
    expect(data.expenses).toEqual([]);
    expect(data.goals).toEqual([]);
    // Sem divisão em novembro: padrão de conta nova, mesmo com outubro gravado
    expect(data.essentialPercentage).toBe(50);
  });

  it("mês novo começa vazio e não mexe no anterior (T016, caso 2)", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 500000 });
    await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 5 });

    const december = await getPlanningData(users.userA, DECEMBER);
    expect(december).toMatchObject({
      hasPlanning: false,
      incomes: [],
      expenses: [],
      goals: [],
      essentialPercentage: 50,
      freePercentage: 0,
      revenueCents: 0,
    });
    const november = await getPlanningData(users.userA, TEST_MONTH);
    expect(november).toMatchObject({ hasPlanning: true, essentialPercentage: 70, revenueCents: 500000 });
  });

  it("um mês só com gastos planejados continua sem planejamento (FR-006)", async () => {
    const category = await getAnyCategory();
    await createExpenseRow(users.userA, { name: "Aluguel", amountCents: 100, categoryId: category.id });
    expect((await getPlanningData(users.userA, TEST_MONTH)).hasPlanning).toBe(false);
  });

  it("calcula os limites do mês com o planejamento daquele mês (FR-010)", async () => {
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 1000000 });
    await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 5 });
    await createIncomeRow(users.userA, { name: "Outubro", amountCents: 200000, month: OCTOBER });

    await expect(getMonthLimits(users.userA, TEST_MONTH)).resolves.toEqual({
      month: TEST_MONTH,
      hasPlanning: true,
      revenueCents: 1000000,
      presentPercentage: 70,
      partPercentages: { essentials: 65, free: 5 },
      presentLimitCents: 700000,
      partLimitCents: { essentials: 650000, free: 50000 },
    });
    await expect(getMonthLimits(users.userA, OCTOBER)).resolves.toMatchObject({
      revenueCents: 200000,
      presentPercentage: 50,
      presentLimitCents: 100000,
    });
    await expect(getMonthLimits(users.userA, DECEMBER)).resolves.toMatchObject({
      hasPlanning: false,
      presentLimitCents: 0,
      partLimitCents: { essentials: 0, free: 0 },
    });
  });

  it("lista os meses com ganho e o primeiro mês planejado (T027, caso 5)", async () => {
    const category = await getAnyCategory();
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100 });
    await createIncomeRow(users.userA, { name: "Novembro 2", amountCents: 100 });
    await createIncomeRow(users.userA, { name: "Dezembro", amountCents: 100, month: DECEMBER });
    // Outubro só com gasto planejado: não conta como mês planejado
    await createExpenseRow(users.userA, {
      name: "Aluguel",
      amountCents: 100,
      categoryId: category.id,
      month: OCTOBER,
    });
    await createIncomeRow(users.userB, { name: "De B", amountCents: 100, month: OCTOBER });

    await expect(getPlanningMonths(users.userA)).resolves.toEqual({
      months: [DECEMBER, TEST_MONTH],
      firstPlannedMonth: TEST_MONTH,
    });
  });

  it("mês com ganho e sem confirmação não conta como planejado, mas os limites seguem a renda (feature 015, FR-004)", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000000, planned: false });
    await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 5 });

    const data = await getPlanningData(users.userA, TEST_MONTH);
    expect(data.hasPlanning).toBe(false);
    expect(data.revenueCents).toBe(1000000);

    const limits = await getMonthLimits(users.userA, TEST_MONTH);
    expect(limits.hasPlanning).toBe(false);
    expect(limits.revenueCents).toBe(1000000);
    expect(limits.presentLimitCents).toBe(700000);
  });

  it("mês confirmado conta como planejado", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000, planned: false });
    await createPersonalPlanningRow(users.userA, TEST_MONTH);
    expect((await getPlanningData(users.userA, TEST_MONTH)).hasPlanning).toBe(true);
    expect((await getMonthLimits(users.userA, TEST_MONTH)).hasPlanning).toBe(true);
  });

  it("um fluxo em andamento (etapas salvas, sem confirmar) ainda não conta como planejado", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000, planned: false });
    await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
    expect((await getPlanningData(users.userA, TEST_MONTH)).hasPlanning).toBe(false);
  });

  it("getPlanningMonths lista só os meses confirmados", async () => {
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100 });
    await createIncomeRow(users.userA, { name: "Dezembro", amountCents: 100, month: DECEMBER, planned: false });
    await expect(getPlanningMonths(users.userA)).resolves.toEqual({
      months: [TEST_MONTH],
      firstPlannedMonth: TEST_MONTH,
    });
  });

  it("sem ganhos, não há meses planejados", async () => {
    await expect(getPlanningMonths(users.userA)).resolves.toEqual({
      months: [],
      firstPlannedMonth: null,
    });
  });
});
