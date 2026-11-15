import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createCoupleWithInvite,
  createCouplePlanningRow,
  createProfileRow,
  createTestUsers,
  freezeTestClock,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import {
  getCouplePlanningPeople,
  getCouplePlanningState,
  getCouplePlanningStatus,
} from "@/features/couple-planning/queries";

// Consultas base do planejamento do casal (feature 012, T014). As consultas por etapa (Receita,
// Gastos e Revisão) são cobertas nos blocos seguintes deste arquivo.

describe("consultas do planejamento do casal", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("getCouplePlanningPeople", () => {
    it("sem casal devolve null", async () => {
      await expect(getCouplePlanningPeople(users.userA)).resolves.toBeNull();
    });

    it("o usuário logado vem primeiro e splitOrder segue quem convidou e quem aceitou", async () => {
      await createProfileRow(users.userA, { firstName: "Ana", lastName: "Lima" });
      await createProfileRow(users.userB, { firstName: "Bruno", lastName: "Reis" });
      // A convidou e B aceitou
      await createCoupleWithInvite(users.userA, users.userB);

      const seenByA = await getCouplePlanningPeople(users.userA);
      expect(seenByA?.map((p) => [p.userId, p.firstName, p.isMe, p.splitOrder])).toEqual([
        [users.userA, "Ana", true, 1],
        [users.userB, "Bruno", false, 2],
      ]);

      const seenByB = await getCouplePlanningPeople(users.userB);
      expect(seenByB?.map((p) => [p.userId, p.isMe, p.splitOrder])).toEqual([
        [users.userB, true, 2],
        [users.userA, false, 1],
      ]);
    });

    it("invertendo quem convidou, a ordem de divisão também inverte", async () => {
      await createCoupleWithInvite(users.userB, users.userA);
      const people = await getCouplePlanningPeople(users.userA);
      expect(people?.map((p) => [p.userId, p.splitOrder])).toEqual([
        [users.userA, 2],
        [users.userB, 1],
      ]);
    });

    it("pessoa sem nome aparece pelo email", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      const people = await getCouplePlanningPeople(users.userA);
      expect(people?.[0].firstName).toBe("usuario.a@teste.local");
      expect(people?.[0].initials).toBe("U");
    });
  });

  describe("getCouplePlanningState", () => {
    it("sem casal devolve null", async () => {
      await expect(getCouplePlanningState(users.userA, TEST_MONTH)).resolves.toBeNull();
    });

    it("sem linha do mês, tudo falso", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      await expect(getCouplePlanningState(users.userA, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        previousMonth: "2026-10-01",
        incomeSaved: false,
        expensesSaved: false,
        confirmed: false,
      });
    });

    it("traduz os carimbos do mês, igual para os dois membros", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      for (const userId of [users.userA, users.userB]) {
        await expect(getCouplePlanningState(userId, TEST_MONTH)).resolves.toMatchObject({
          incomeSaved: true,
          expensesSaved: false,
          confirmed: false,
        });
      }
    });

    it("ignora o planejamento de outro mês", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await createCouplePlanningRow(coupleId, "2026-10-01", { confirmed: true });
      await expect(getCouplePlanningState(users.userA, TEST_MONTH)).resolves.toMatchObject({
        incomeSaved: false,
        confirmed: false,
      });
    });
  });

  describe("getCouplePlanningStatus", () => {
    it("sem casal devolve null", async () => {
      await expect(getCouplePlanningStatus(users.userA, TEST_MONTH)).resolves.toBeNull();
    });

    it("devolve o mês e se está confirmado", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await expect(getCouplePlanningStatus(users.userA, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        confirmed: false,
      });
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      await expect(getCouplePlanningStatus(users.userB, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        confirmed: true,
      });
    });
  });
});
