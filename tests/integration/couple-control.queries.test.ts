import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createActualExpenseRow,
  createCoupleActualExpenseRow,
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  createCoupleWithInvite,
  createIncomeRow,
  createProfileRow,
  createTestUsers,
  freezeTestClock,
  getAnyCategory,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { getCoupleControlData } from "@/features/couple-control/queries";
import { getCoupleHomeMonthData } from "@/features/couple-home/queries";

// Consultas do Controle do casal (feature 016). A usuária A convidou e o B aceitou.
// Estes testes precisam de banco de teste e não rodam sem Supabase local.

const TODAY = "2026-11-13";

describe("getCoupleControlData", () => {
  let users: TestUsers;
  let categoryId: string;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createProfileRow(users.userA, { firstName: "Ana", color: "pink" });
    await createProfileRow(users.userB, { firstName: "Bruno", color: "green" });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sem casal → null", async () => {
    await resetDatabase();
    expect(await getCoupleControlData(users.userA, TODAY)).toBeNull();
  });

  it("casal sem planejamento do mês → unplanned", async () => {
    expect(await getCoupleControlData(users.userA, TODAY)).toEqual({ status: "unplanned" });
  });

  it("planejamento não confirmado → unplanned", async () => {
    await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
    expect(await getCoupleControlData(users.userA, TODAY)).toEqual({ status: "unplanned" });
  });

  describe("planejamento confirmado", () => {
    beforeEach(async () => {
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 700_000, categoryId, group: "essentials" });
      await createCoupleExpenseRow(planning.id, { name: "Mercado", amountCents: 100_000, categoryId, group: "essentials", position: 1 });
      await createCoupleExpenseRow(planning.id, { name: "Lazer", amountCents: 200_000, categoryId, group: "free" });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 500_000 });
    });

    it("limites por parte sem as metas e porcentagens sobre o limite", async () => {
      const data = await getCoupleControlData(users.userA, TODAY);
      expect(data).toMatchObject({
        status: "open",
        today: TODAY,
        partLimitCents: { essentials: 800_000, free: 200_000 },
        presentLimitCents: 1_000_000,
        partPercentages: { essentials: 80, free: 20 },
      });
    });

    it("as pessoas vêm com o usuário logado primeiro", async () => {
      const forA = await getCoupleControlData(users.userA, TODAY);
      const forB = await getCoupleControlData(users.userB, TODAY);
      const summary = (data: Awaited<ReturnType<typeof getCoupleControlData>>) =>
        data && data.status === "open"
          ? data.people.map((person) => [person.firstName, person.color, person.isMe])
          : null;
      expect(summary(forA)).toEqual([["Ana", "pink", true], ["Bruno", "green", false]]);
      expect(summary(forB)).toEqual([["Bruno", "green", true], ["Ana", "pink", false]]);
    });

    it("traz os gastos dos dois membros do mês, do mais recente ao mais antigo, com quem pagou", async () => {
      await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Mercado", amountCents: 5000, categoryId, spentOn: "2026-11-05" });
      await createCoupleActualExpenseRow(coupleId, users.userB, { name: "Cinema", amountCents: 3000, categoryId, spentOn: "2026-11-06", part: "free" });
      const data = await getCoupleControlData(users.userA, TODAY);
      expect(data && data.status === "open" ? data.expenses.map((item) => [item.name, item.paidByUserId, item.source]) : null).toEqual([
        ["Cinema", users.userB, "couple"],
        ["Mercado", users.userA, "couple"],
      ]);
    });

    it("não traz gasto individual nem de outro mês", async () => {
      await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Do casal", amountCents: 5000, categoryId, spentOn: "2026-11-05" });
      await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Outubro", amountCents: 9999, categoryId, spentOn: "2026-10-30" });
      await createActualExpenseRow(users.userA, { name: "Individual", amountCents: 7777, categoryId, spentOn: "2026-11-05" });
      const data = await getCoupleControlData(users.userA, TODAY);
      expect(data && data.status === "open" ? data.expenses.map((item) => item.name) : null).toEqual(["Do casal"]);
    });

    it("cada pessoa tem percent e limitCents iguais aos da Home do casal, e os limites somam o do casal (feature 017)", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000 });
      await createIncomeRow(users.userB, { name: "Freela", amountCents: 600_000 });
      const control = await getCoupleControlData(users.userA, TODAY);
      const home = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
      if (control?.status !== "open" || !home) throw new Error("dados esperados");
      expect(control.people.map((person) => [person.userId, person.percent, person.limitCents])).toEqual(
        home.people.map((person) => [person.userId, person.percent, person.limitCents]),
      );
      expect(control.people.map((person) => person.percent)).toEqual([60, 40]);
      expect(control.people[0].limitCents + control.people[1].limitCents).toBe(control.presentLimitCents);
    });

    it("sem renda nos dois, a divisão é 50/50", async () => {
      const control = await getCoupleControlData(users.userA, TODAY);
      if (control?.status !== "open") throw new Error("dados esperados");
      expect(control.people.map((person) => person.percent)).toEqual([50, 50]);
    });
  });
});
