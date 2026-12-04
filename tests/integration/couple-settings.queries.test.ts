import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  createCoupleSplitRow,
  createCoupleWithInvite,
  createIncomeRow,
  createProfileRow,
  createTestUsers,
  createThirdTestUser,
  freezeTestClock,
  getAnyCategory,
  resetDatabase,
  TEST_MONTH,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { getCoupleControlData } from "@/features/couple-control/queries";
import { getCoupleHomeMonthData } from "@/features/couple-home/queries";
import {
  getCouplePlanPageData,
  getCoupleReview,
  getCoupleShareOfMonth,
} from "@/features/couple-planning/queries";
import { dissolveCouple } from "@/features/couple-settings/actions";
import { getCoupleSettings } from "@/features/couple-settings/queries";
import { getCoupleSplitRule } from "@/features/couple-settings/split-rule";

// Consultas da divisão do casal (feature 020, T022). Relógio em 13/11/2026: novembro é o mês atual.
const PREVIOUS = "2026-10-01";
const TODAY = "2026-11-13";

describe("divisão do casal nas consultas", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    freezeTestClock();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  /** Casal A (convidou, renda 6.000) e B (aceitou, renda 4.000), com o mês planejado e confirmado. */
  async function seedCouple(months: string[] = [TEST_MONTH]) {
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createProfileRow(users.userA, { firstName: "Ana" });
    await createProfileRow(users.userB, { firstName: "Bruno" });
    const housing = await getAnyCategory("Moradia");
    for (const month of months) {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 600_000, month });
      await createIncomeRow(users.userB, { name: "Freela", amountCents: 400_000, month });
      const planning = await createCouplePlanningRow(coupleId, month, { confirmed: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 100_000, categoryId: housing.id });
      await createCoupleExpenseRow(planning.id, {
        name: "Cinema",
        amountCents: 20_000,
        categoryId: housing.id,
        group: "free",
      });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 10_000 });
    }
  }

  describe("getCoupleSplitRule", () => {
    it("sem linha devolve a divisão proporcional (FR-019)", async () => {
      await seedCouple();
      await expect(getCoupleSplitRule(coupleId, TEST_MONTH)).resolves.toEqual({
        mode: "proportional",
        customUserId: null,
        customPercent: null,
      });
    });

    it("usa a última linha até o mês; meses anteriores à primeira ficam proporcionais", async () => {
      await seedCouple();
      await createCoupleSplitRow(coupleId, { month: "2026-09-01", mode: "equal", updatedBy: users.userA });
      await createCoupleSplitRow(coupleId, {
        month: "2026-11-01",
        mode: "custom",
        customUserId: users.userB,
        customPercent: 80,
        updatedBy: users.userB,
      });
      expect((await getCoupleSplitRule(coupleId, "2026-08-01")).mode).toBe("proportional");
      expect((await getCoupleSplitRule(coupleId, "2026-10-01")).mode).toBe("equal");
      expect(await getCoupleSplitRule(coupleId, "2026-12-01")).toEqual({
        mode: "custom",
        customUserId: users.userB,
        customPercent: 80,
      });
    });
  });

  describe("getCoupleSettings", () => {
    it("sem casal devolve null", async () => {
      await expect(getCoupleSettings(users.userA)).resolves.toBeNull();
    });

    it("com casal: parceiro, pessoas na ordem convidou/aceitou e slider na proporcional atual", async () => {
      await seedCouple();
      const settings = await getCoupleSettings(users.userB);
      expect(settings?.partner.firstName).toBe("Ana");
      expect(settings?.people.map((p) => [p.firstName, p.isMe])).toEqual([
        ["Ana", false],
        ["Bruno", true],
      ]);
      expect(settings?.rule.mode).toBe("proportional");
      expect(settings?.initialLeftPercent).toBe(60);
    });

    it("o slider começa na porcentagem lembrada, convertida para a pessoa da esquerda", async () => {
      await seedCouple();
      await createCoupleSplitRow(coupleId, {
        mode: "equal",
        customUserId: users.userB,
        customPercent: 80,
        updatedBy: users.userB,
      });
      expect((await getCoupleSettings(users.userA))?.initialLeftPercent).toBe(20);
    });
  });

  describe("todas as telas seguem a divisão do mês (FR-024 a FR-027)", () => {
    beforeEach(async () => {
      await seedCouple([PREVIOUS, TEST_MONTH]);
      await createCoupleSplitRow(coupleId, { month: TEST_MONTH, mode: "equal", updatedBy: users.userA });
    });

    it("Revisão do casal: 50/50 no mês atual, proporcional no anterior", async () => {
      const current = await getCoupleReview(users.userA, TEST_MONTH);
      expect(current?.people.map((p) => [p.percent, p.shareCents])).toEqual([
        [50, 65_000],
        [50, 65_000],
      ]);
      const previous = await getCoupleReview(users.userA, PREVIOUS);
      expect(previous?.people.map((p) => p.percent)).toEqual([60, 40]);
    });

    it("página do casal: porcentagens 50/50", async () => {
      const data = await getCouplePlanPageData(users.userA, TEST_MONTH);
      expect(data?.split.people.map((p) => [p.percent, p.presentCents, p.futureCents])).toEqual([
        [50, 60_000, 5_000],
        [50, 60_000, 5_000],
      ]);
    });

    it("Home do casal: limites 50/50", async () => {
      const data = await getCoupleHomeMonthData(users.userA, TEST_MONTH, TODAY);
      expect(data?.people.map((p) => [p.percent, p.limitCents])).toEqual([
        [50, 60_000],
        [50, 60_000],
      ]);
    });

    it("Controle do casal: limites 50/50", async () => {
      const data = await getCoupleControlData(users.userA, TODAY);
      expect(data?.status).toBe("open");
      if (data?.status !== "open") return;
      expect(data.people.map((p) => [p.percent, p.limitCents])).toEqual([
        [50, 60_000],
        [50, 60_000],
      ]);
    });

    it("Gastos do Casal no individual: metade no mês atual, proporcional no anterior", async () => {
      await expect(getCoupleShareOfMonth(users.userB, TEST_MONTH)).resolves.toEqual({
        essentialsCents: 50_000,
        freeCents: 10_000,
        goalsCents: 5_000,
      });
      await expect(getCoupleShareOfMonth(users.userB, PREVIOUS)).resolves.toEqual({
        essentialsCents: 40_000,
        freeCents: 8_000,
        goalsCents: 4_000,
      });
    });
  });

  // Feature 020 (T039): "Gastos do Casal" depois de desfeita a parceria
  describe("getCoupleShareOfMonth depois de desfeita a parceria", () => {
    beforeEach(async () => {
      await seedCouple([PREVIOUS, TEST_MONTH]);
      mockAuthenticatedUser(users.userB);
      await dissolveCouple();
    });

    it("o mês anterior devolve a parte congelada; o mês atual, null", async () => {
      const frozen = { essentialsCents: 40_000, freeCents: 8_000, goalsCents: 4_000 };
      await expect(getCoupleShareOfMonth(users.userB, PREVIOUS)).resolves.toEqual(frozen);
      await expect(getCoupleShareOfMonth(users.userB, TEST_MONTH)).resolves.toBeNull();

      // Editar a renda do ex-parceiro depois não muda o valor congelado
      await createIncomeRow(users.userA, { name: "Bônus", amountCents: 900_000, month: PREVIOUS });
      await expect(getCoupleShareOfMonth(users.userB, PREVIOUS)).resolves.toEqual(frozen);
    });

    it("um casal novo com Gastos salva no mês tem precedência sobre a parte congelada", async () => {
      const userC = await createThirdTestUser();
      const { coupleId: newCouple } = await createCoupleWithInvite(users.userB, userC);
      await createCouplePlanningRow(newCouple, PREVIOUS, { expensesSaved: true });
      await expect(getCoupleShareOfMonth(users.userB, PREVIOUS)).resolves.toEqual({
        essentialsCents: 0,
        freeCents: 0,
        goalsCents: 0,
      });
    });
  });
});
