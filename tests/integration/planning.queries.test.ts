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
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCoupleWithInvite,
  createCouplePlanningRow,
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

// Parte do casal no Planejamento individual (feature 015, T052)
describe("getPlanningData — parte do casal", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  /** Casal com rendas 9.000 (quem convidou) e 6.000, e os gastos do exemplo do US4. */
  async function seedCouple(stamps: { expensesSaved?: boolean } = { expensesSaved: true }) {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createIncomeRow(users.userA, { name: "Salário A", amountCents: 900_000 });
    await createIncomeRow(users.userB, { name: "Salário B", amountCents: 600_000 });
    const { id } = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, ...stamps });
    await createCoupleExpenseRow(id, { name: "Aluguel", amountCents: 680_000, categoryId, group: "essentials", position: 0 });
    await createCoupleExpenseRow(id, { name: "Cinema", amountCents: 52_000, categoryId, group: "free", position: 0 });
    await createCoupleGoalRow(id, { name: "Viagem", amountCents: 350_000, position: 0 });
    return { coupleId, planningId: id };
  }

  it("com a etapa Gastos do casal salva (sem confirmar), cada membro recebe a parte dele nos totais", async () => {
    await seedCouple();
    await createExpenseRow(users.userA, { name: "Meu gasto", amountCents: 10_000, categoryId, part: "essentials" });
    await createGoalRow(users.userA, { name: "Minha meta", amountCents: 5_000 });

    const a = await getPlanningData(users.userA, TEST_MONTH);
    expect(a.coupleShare).toEqual({ essentialsCents: 408_000, freeCents: 31_200, goalsCents: 210_000 });
    expect(a.expensesTotalCentsByPart).toEqual({ essentials: 418_000, free: 31_200 });
    expect(a.expensesTotalCents).toBe(449_200);
    expect(a.goalsTotalCents).toBe(215_000);
    // A lista de gastos próprios não ganha o item: ele nunca vai ao banco
    expect(a.expenses.map((item) => item.name)).toEqual(["Meu gasto"]);

    const b = await getPlanningData(users.userB, TEST_MONTH);
    expect(b.coupleShare).toEqual({ essentialsCents: 272_000, freeCents: 20_800, goalsCents: 140_000 });
    expect(b.expensesTotalCents).toBe(292_800);
    expect(b.goalsTotalCents).toBe(140_000);
  });

  it("as partes das duas pessoas somam o total do casal em cada balde", async () => {
    await seedCouple();
    const a = (await getPlanningData(users.userA, TEST_MONTH)).coupleShare!;
    const b = (await getPlanningData(users.userB, TEST_MONTH)).coupleShare!;
    expect(a.essentialsCents + b.essentialsCents).toBe(680_000);
    expect(a.freeCents + b.freeCents).toBe(52_000);
    expect(a.goalsCents + b.goalsCents).toBe(350_000);
  });

  it("sem casal, ou com o casal sem a etapa Gastos salva, coupleShare é null e os totais não mudam", async () => {
    const solo = await getPlanningData(users.userA, TEST_MONTH);
    expect(solo.coupleShare).toBeNull();
    expect(solo.expensesTotalCents).toBe(0);

    await seedCouple({ expensesSaved: false });
    const pending = await getPlanningData(users.userA, TEST_MONTH);
    expect(pending.coupleShare).toBeNull();
    expect(pending.expensesTotalCents).toBe(0);
    expect(pending.goalsTotalCents).toBe(0);
  });

  it("mudar a renda de um membro muda a parte dos dois na leitura seguinte (FR-021)", async () => {
    await seedCouple();
    const before = (await getPlanningData(users.userA, TEST_MONTH)).coupleShare!;
    await prisma.income.updateMany({
      where: { userId: users.userB, month: TEST_MONTH_DATE },
      data: { amount: "9000.00" },
    });
    const afterA = (await getPlanningData(users.userA, TEST_MONTH)).coupleShare!;
    const afterB = (await getPlanningData(users.userB, TEST_MONTH)).coupleShare!;
    expect(afterA.essentialsCents).toBe(340_000);
    expect(afterA.essentialsCents).toBeLessThan(before.essentialsCents);
    expect(afterA.essentialsCents + afterB.essentialsCents).toBe(680_000);
  });

  it("só o mês pedido: a parte do casal de outro mês não entra", async () => {
    await seedCouple();
    const other = await getPlanningData(users.userA, "2026-10-01");
    expect(other.coupleShare).toBeNull();
  });
});
