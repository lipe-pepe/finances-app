import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createActualExpenseRow,
  createCoupleWithInvite,
  createCouplePlanningRow,
  createIncomeRow,
  createTestUsers,
  getAnyCategory,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";
import { getControlData } from "@/features/control/queries";
import { getHomeMonthData, getHomeMonths } from "@/features/home/queries";
import { getMonthLimits } from "@/features/planning/queries";

// Consultas da Home (feature 009, contracts/server-actions.md)

const TODAY = "2026-11-13";

describe("getHomeMonthData", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("mês atual com ganho: status open, gastos só do mês e limites do mês (T007)", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000000 });
    await setAllocation(users.userA, { essentialPercentage: 70, freePercentage: 5 });
    const spent = { amountCents: 25000, categoryId };
    await createActualExpenseRow(users.userA, { ...spent, name: "Novembro", spentOn: "2026-11-05" });
    await createActualExpenseRow(users.userA, { ...spent, name: "Outubro", spentOn: "2026-10-30" });
    await createActualExpenseRow(users.userB, { ...spent, name: "De B", spentOn: "2026-11-05" });

    const data = await getHomeMonthData(users.userA, "2026-11-01", TODAY);
    expect(data.status).toBe("open");
    expect(data.actualExpenses.map((item) => item.name)).toEqual(["Novembro"]);
    expect(data.limits).toEqual(await getMonthLimits(users.userA, "2026-11-01"));

    // SC-004: mesmos números do Controle com "Todos"
    const control = await getControlData(users.userA, TODAY);
    expect(data.limits.presentLimitCents).toBe(control.presentLimitCents);
    expect(data.actualExpenses).toEqual(control.actualExpenses);
  });

  it("mês atual sem ganho: status unplanned", async () => {
    const data = await getHomeMonthData(users.userA, "2026-11-01", TODAY);
    expect(data.status).toBe("unplanned");
  });

  it("mês com ganho sem confirmação: unplanned no atual e closedUnplanned no anterior (feature 015)", async () => {
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100000, planned: false });
    await createIncomeRow(users.userA, { name: "Outubro", amountCents: 100000, month: "2026-10-01", planned: false });

    const current = await getHomeMonthData(users.userA, "2026-11-01", TODAY);
    expect(current.status).toBe("unplanned");
    // Os limites continuam calculados pela renda
    expect(current.limits.revenueCents).toBe(100000);

    const previous = await getHomeMonthData(users.userA, "2026-10-01", TODAY);
    expect(previous.status).toBe("closedUnplanned");
  });

  it("mês fechado com e sem planejamento (T021)", async () => {
    await createIncomeRow(users.userA, { name: "Setembro", amountCents: 300000, month: "2026-09-01" });
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100000 });

    const september = await getHomeMonthData(users.userA, "2026-09-01", TODAY);
    expect(september.status).toBe("closed");
    expect(september.limits.revenueCents).toBe(300000);

    const october = await getHomeMonthData(users.userA, "2026-10-01", TODAY);
    expect(october.status).toBe("closedUnplanned");
  });
});

describe("getHomeMonths (T021)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("sem planejamento, só o mês atual", async () => {
    await expect(getHomeMonths(users.userA, TODAY)).resolves.toEqual(["2026-11-01"]);
  });

  it("do primeiro mês planejado até o atual, incluindo meses pulados", async () => {
    await createIncomeRow(users.userA, { name: "Setembro", amountCents: 100, month: "2026-09-01" });
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100 });
    await createIncomeRow(users.userB, { name: "De B", amountCents: 100, month: "2026-01-01" });
    await expect(getHomeMonths(users.userA, TODAY)).resolves.toEqual([
      "2026-11-01",
      "2026-10-01",
      "2026-09-01",
    ]);
  });

  it("começa no menor entre o primeiro mês com renda e o primeiro planejamento confirmado do casal (feature 014)", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createIncomeRow(users.userA, { name: "Setembro", amountCents: 100, month: "2026-09-01" });
    // O planejamento do casal em julho, confirmado, vem antes; o de agosto sem confirmar não conta
    await createCouplePlanningRow(coupleId, "2026-07-01", { confirmed: true });
    await createCouplePlanningRow(coupleId, "2026-06-01", { incomeSaved: true });
    const months = await getHomeMonths(users.userA, TODAY);
    expect(months.at(0)).toBe("2026-11-01");
    expect(months.at(-1)).toBe("2026-07-01");
    // O parceiro, sem renda própria, vê a mesma lista pelo planejamento do casal
    await expect(getHomeMonths(users.userB, TODAY)).resolves.toEqual(months);
  });

  it("só o casal planejou: a lista parte do primeiro planejamento dele", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, "2026-10-01", { confirmed: true });
    await expect(getHomeMonths(users.userA, TODAY)).resolves.toEqual(["2026-11-01", "2026-10-01"]);
  });
});
