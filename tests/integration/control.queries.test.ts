import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH_DATE,
  createActualExpenseRow,
  createCoupleActualExpenseRow,
  createCoupleWithInvite,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
  createIncomeRow,
} from "../setup/db";
import { getActualExpensesOfMonth, getControlData } from "@/features/control/queries";
import { getHomeMonthData } from "@/features/home/queries";

describe("getControlData", () => {
  let users: TestUsers;
  let housing: { id: string; name: string };
  let food: { id: string; name: string };

  beforeAll(async () => {
    users = await createTestUsers();
    housing = await getAnyCategory("Moradia");
    food = await getAnyCategory("Alimentação");
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("retorna só os gastos realizados do usuário no mês, mais recentes primeiro", async () => {
    const add = (userId: string, name: string, spentOn: string, categoryId = housing.id) =>
      createActualExpenseRow(userId, { name, amountCents: 1000, categoryId, spentOn });
    await add(users.userA, "Outubro", "2026-10-31");
    await add(users.userA, "Dezembro", "2026-12-01");
    await add(users.userB, "De B", "2026-11-05");
    await add(users.userA, "Dia 2", "2026-11-02", food.id);
    await add(users.userA, "Dia 9 (primeiro)", "2026-11-09");
    await add(users.userA, "Dia 9 (segundo)", "2026-11-09");

    const data = await getControlData(users.userA, "2026-11-09");
    expect(data.today).toBe("2026-11-09");
    expect(data.actualExpenses.map((item) => item.name)).toEqual([
      "Dia 9 (segundo)",
      "Dia 9 (primeiro)",
      "Dia 2",
    ]);
    expect(data.actualExpenses[2]).toMatchObject({
      amountCents: 1000,
      categoryId: food.id,
      categoryName: "Alimentação",
      spentOn: "2026-11-02",
      part: "essentials" as const,
    });
  });

  it("calcula o limite do Momento Presente e de cada parte (feature 006, FR-018/029)", async () => {
    await prisma.income.createMany({
      data: [
        { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "10000.00" },
        { month: TEST_MONTH_DATE, userId: users.userB, name: "De B", amount: "99999.00" },
      ],
    });
    await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 5 });

    const data = await getControlData(users.userA, "2026-11-09");
    expect(data.presentPercentage).toBe(70);
    expect(data.partPercentages).toEqual({ essentials: 65, free: 5 });
    expect(data.presentLimitCents).toBe(700000);
    expect(data.partLimitCents).toEqual({ essentials: 650000, free: 50000 });
    expect(data).not.toHaveProperty("plannedCentsByCategory");
  });

  it("sem divisão gravada, usa 50% com tudo em Gastos Essenciais", async () => {
    await prisma.income.create({ data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "1000.00" } });
    const data = await getControlData(users.userA, "2026-11-09");
    expect(data.partPercentages).toEqual({ essentials: 50, free: 0 });
    expect(data.partLimitCents).toEqual({ essentials: 50000, free: 0 });
  });

  it("devolve a parte de cada gasto realizado", async () => {
    await createActualExpenseRow(users.userA, {
      name: "Livro",
      amountCents: 8000,
      categoryId: housing.id,
      spentOn: "2026-11-05",
      part: "free",
    });
    const data = await getControlData(users.userA, "2026-11-09");
    expect(data.actualExpenses[0]).toMatchObject({ name: "Livro", part: "free" });
  });

  it("lista as categorias em ordem alfabética", async () => {
    const data = await getControlData(users.userA, "2026-11-09");
    const names = data.categories.map((category) => category.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(names).toContain("Moradia");
  });
});

describe("limites do Controle por mês (feature 010)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("usa só a receita e a divisão do mês de hoje (T009)", async () => {
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 1000000 });
    await createIncomeRow(users.userA, { name: "Outubro", amountCents: 9900000, month: "2026-10-01" });
    await setAllocation(users.userA, { essentialPercentage: 80, month: "2026-10-01" });

    const data = await getControlData(users.userA, "2026-11-09");
    expect(data.presentPercentage).toBe(50);
    expect(data.presentLimitCents).toBe(500000);
  });

  it("mês sem planejamento tem limites zerados (T017, caso 6)", async () => {
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 1000000 });
    const december = await getControlData(users.userA, "2026-12-02");
    expect(december.presentLimitCents).toBe(0);
    expect(december.partLimitCents).toEqual({ essentials: 0, free: 0 });

    await createIncomeRow(users.userA, { name: "Dezembro", amountCents: 200000, month: "2026-12-01" });
    expect((await getControlData(users.userA, "2026-12-02")).presentLimitCents).toBe(100000);
  });
});

describe("getActualExpensesOfMonth (feature 009)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("traz só os gastos do mês pedido e do usuário, mais recentes primeiro", async () => {
    const category = await getAnyCategory();
    const row = (userId: string, name: string, spentOn: string) =>
      createActualExpenseRow(userId, { name, amountCents: 100, categoryId: category.id, spentOn });
    await row(users.userA, "Início de outubro", "2026-10-01");
    await row(users.userA, "Fim de outubro", "2026-10-31");
    await row(users.userA, "Novembro", "2026-11-01");
    await row(users.userB, "Outubro de B", "2026-10-15");

    const items = await getActualExpensesOfMonth(users.userA, "2026-10-01");
    expect(items.map((item) => item.name)).toEqual(["Fim de outubro", "Início de outubro"]);
  });
});

// Gastos do casal no Controle individual (feature 015, T060)
describe("gastos do casal no Controle individual", () => {
  let users: TestUsers;
  let categoryId: string;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory("Moradia")).id;
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
  });

  it("traz os gastos individuais e os do casal registrados pelo usuário, com o source certo e ordenados", async () => {
    await createActualExpenseRow(users.userA, { name: "Individual dia 5", amountCents: 1_000, categoryId, spentOn: "2026-11-05" });
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Casal dia 9", amountCents: 20_000, categoryId, spentOn: "2026-11-09" });
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Casal dia 5", amountCents: 3_000, categoryId, spentOn: "2026-11-05" });

    const items = await getActualExpensesOfMonth(users.userA, "2026-11-01");
    expect(items.map((item) => [item.name, item.source])).toEqual([
      ["Casal dia 9", "couple"],
      // Mesmo dia: o mais recente criado primeiro
      ["Casal dia 5", "couple"],
      ["Individual dia 5", "personal"],
    ]);
    expect(items[0]).toMatchObject({ amountCents: 20_000, categoryName: "Moradia", spentOn: "2026-11-09" });
  });

  it("os gastos do casal do parceiro não aparecem", async () => {
    await createCoupleActualExpenseRow(coupleId, users.userB, { name: "Do parceiro", amountCents: 500, categoryId, spentOn: "2026-11-05" });
    await expect(getActualExpensesOfMonth(users.userA, "2026-11-01")).resolves.toEqual([]);
    expect((await getActualExpensesOfMonth(users.userB, "2026-11-01")).map((item) => item.name)).toEqual(["Do parceiro"]);
  });

  it("só o mês pedido", async () => {
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Outubro", amountCents: 500, categoryId, spentOn: "2026-10-31" });
    await expect(getActualExpensesOfMonth(users.userA, "2026-11-01")).resolves.toEqual([]);
  });

  it("getControlData e getHomeMonthData incluem os dois", async () => {
    await createActualExpenseRow(users.userA, { name: "Individual", amountCents: 1_000, categoryId, spentOn: "2026-11-05" });
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Casal", amountCents: 2_000, categoryId, spentOn: "2026-11-06" });
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 100_000 });

    const control = await getControlData(users.userA, "2026-11-09");
    expect(control.actualExpenses.map((item) => item.name).sort()).toEqual(["Casal", "Individual"]);
    const home = await getHomeMonthData(users.userA, "2026-11-01", "2026-11-09");
    expect(home.actualExpenses.map((item) => item.name).sort()).toEqual(["Casal", "Individual"]);
  });
});
