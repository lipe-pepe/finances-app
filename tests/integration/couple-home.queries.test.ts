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
  createPersonalPlanningRow,
  createProfileRow,
  createTestUsers,
  freezeTestClock,
  getAnyCategory,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { getCoupleHomeMonthData } from "@/features/couple-home/queries";

// Consultas da Home do casal (feature 014, T020). A usuária A convidou e o B aceitou; o exemplo do
// design: rendas 9.000 e 6.000, 10.000 planejados em essenciais e livres.

const TODAY = "2026-11-13";

describe("getCoupleHomeMonthData", () => {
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

  async function seedConfirmedPlanning(month = TEST_MONTH) {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000, month });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 600_000, month });
    const planning = await createCouplePlanningRow(coupleId, month, { confirmed: true });
    await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 700_000, categoryId, group: "essentials" });
    await createCoupleExpenseRow(planning.id, { name: "Lazer", amountCents: 300_000, categoryId, group: "free" });
    return planning;
  }

  it("mês atual planejado: limites proporcionais à renda, iguais para os dois membros (FR-005)", async () => {
    await seedConfirmedPlanning();
    const forA = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
    const forB = await getCoupleHomeMonthData(users.userB, TEST_MONTH, TODAY);

    expect(forA?.status).toBe("open");
    expect(forA?.togetherLimitCents).toBe(1_000_000);
    // O usuário logado vem primeiro
    expect(forA?.people.map((person) => [person.firstName, person.isMe, person.percent, person.limitCents])).toEqual([
      ["Ana", true, 60, 600_000],
      ["Bruno", false, 40, 400_000],
    ]);
    expect(forB?.people.map((person) => [person.firstName, person.isMe, person.percent, person.limitCents])).toEqual([
      ["Bruno", true, 40, 400_000],
      ["Ana", false, 60, 600_000],
    ]);
    expect(forA?.people[0].color).toBe("pink");
  });

  it("as metas não entram no limite (FR-005)", async () => {
    const planning = await seedConfirmedPlanning();
    await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 500_000 });
    expect((await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY))?.togetherLimitCents).toBe(1_000_000);
  });

  it("gastos só do casal e do mês, com quem registrou; os individuais nunca aparecem (FR-022)", async () => {
    await seedConfirmedPlanning();
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Mercado", amountCents: 5000, categoryId, spentOn: "2026-11-05" });
    await createCoupleActualExpenseRow(coupleId, users.userB, { name: "Cinema", amountCents: 3000, categoryId, spentOn: "2026-11-06", part: "free" });
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Outubro", amountCents: 9999, categoryId, spentOn: "2026-10-30" });
    await createActualExpenseRow(users.userA, { name: "Individual", amountCents: 7777, categoryId, spentOn: "2026-11-05" });

    const data = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
    expect(data?.expenses).toEqual(
      expect.arrayContaining([
        { userId: users.userA, amountCents: 5000, spentOn: "2026-11-05", part: "essentials" },
        { userId: users.userB, amountCents: 3000, spentOn: "2026-11-06", part: "free" },
      ]),
    );
    expect(data?.expenses).toHaveLength(2);
  });

  it("planejamento não confirmado: status unplanned, limites zerados e sem gastos", async () => {
    await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
    await createCoupleActualExpenseRow(coupleId, users.userA, { name: "Mercado", amountCents: 5000, categoryId, spentOn: "2026-11-05" });
    const data = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
    expect(data?.status).toBe("unplanned");
    expect(data?.togetherLimitCents).toBe(0);
    expect(data?.people.map((person) => person.limitCents)).toEqual([0, 0]);
    expect(data?.expenses).toEqual([]);
  });

  it("mês anterior: closed com planejamento e closedUnplanned sem ele", async () => {
    await seedConfirmedPlanning("2026-10-01");
    expect((await getCoupleHomeMonthData(users.userA, "2026-10-01", TODAY))?.status).toBe("closed");
    expect((await getCoupleHomeMonthData(users.userA, "2026-09-01", TODAY))?.status).toBe("closedUnplanned");
  });

  it("sem casal devolve null", async () => {
    await resetDatabase();
    expect(await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY)).toBeNull();
  });
});

// Aviso de planejamento individual pendente na aba Casal (feature 015, T057)
describe("getCoupleHomeMonthData — personalPlanningPending", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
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

  async function seedCouple(month: string, stamps: { confirmed?: boolean; incomeSaved?: boolean }) {
    // Rendas sem confirmar o individual: o que importa aqui é personal_plannings.confirmed_at
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000, month, planned: false });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 600_000, month, planned: false });
    await createCouplePlanningRow(coupleId, month, stamps);
  }

  it("é true só no mês atual, com o casal confirmado e o usuário sem confirmação individual", async () => {
    await seedCouple(TEST_MONTH, { confirmed: true });
    const data = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
    expect(data?.personalPlanningPending).toBe(true);
  });

  it("é false com o individual confirmado", async () => {
    await seedCouple(TEST_MONTH, { confirmed: true });
    await createPersonalPlanningRow(users.userA, TEST_MONTH);
    expect((await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY))?.personalPlanningPending).toBe(false);
  });

  it("é false com o casal ainda não confirmado", async () => {
    await seedCouple(TEST_MONTH, { incomeSaved: true });
    expect((await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY))?.personalPlanningPending).toBe(false);
  });

  it("é false em mês anterior, mesmo com o casal confirmado", async () => {
    await seedCouple("2026-10-01", { confirmed: true });
    expect((await getCoupleHomeMonthData(users.userA, "2026-10-01", TODAY))?.personalPlanningPending).toBe(false);
  });

  it("cada membro vê o próprio aviso: o parceiro confirmado vê false enquanto o usuário vê true", async () => {
    await seedCouple(TEST_MONTH, { confirmed: true });
    await createPersonalPlanningRow(users.userB, TEST_MONTH);
    expect((await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY))?.personalPlanningPending).toBe(true);
    expect((await getCoupleHomeMonthData(users.userB, TEST_MONTH, TODAY))?.personalPlanningPending).toBe(false);
  });
});
