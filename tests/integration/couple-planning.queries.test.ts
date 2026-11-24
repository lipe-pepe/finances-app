import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createCoupleWithInvite,
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  getAnyCategory,
  createIncomeRow,
  createProfileRow,
  createTestUsers,
  freezeTestClock,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import {
  getCoupleExpensesStep,
  getCoupleReview,
  getCouplePlanPageData,
  getCoupleIncomeStep,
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

    it("cada pessoa vem com a cor do perfil, e azul sem linha em profiles (feature 013)", async () => {
      await createProfileRow(users.userA, { firstName: "Ana", color: "orange" });
      await createCoupleWithInvite(users.userA, users.userB);
      const people = await getCouplePlanningPeople(users.userA);
      expect(people?.map((p) => [p.userId, p.color])).toEqual([
        [users.userA, "orange"],
        [users.userB, "blue"],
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

  describe("getCoupleIncomeStep", () => {
    it("sem casal devolve null", async () => {
      await expect(getCoupleIncomeStep(users.userA, TEST_MONTH)).resolves.toBeNull();
    });

    it("devolve a renda do mês e do mês anterior de cada pessoa, o usuário logado primeiro", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000 });
      await createIncomeRow(users.userA, { name: "Extra", amountCents: 50_000 });
      await createIncomeRow(users.userA, { name: "Outubro A", amountCents: 100, month: "2026-10-01" });
      await createIncomeRow(users.userB, { name: "Freela", amountCents: 600_000 });
      await createIncomeRow(users.userB, { name: "Dois meses atrás", amountCents: 1, month: "2026-09-01" });

      const seenByB = await getCoupleIncomeStep(users.userB, TEST_MONTH);
      expect(seenByB).toEqual([
        {
          userId: users.userB,
          incomes: [{ name: "Freela", amountCents: 600_000 }],
          previousIncomes: [],
        },
        {
          userId: users.userA,
          incomes: [
            { name: "Salário", amountCents: 900_000 },
            { name: "Extra", amountCents: 50_000 },
          ],
          previousIncomes: [{ name: "Outubro A", amountCents: 100 }],
        },
      ]);
    });
  });

  describe("getCoupleExpensesStep", () => {
    it("sem casal devolve null", async () => {
      await expect(getCoupleExpensesStep(users.userA, TEST_MONTH)).resolves.toBeNull();
    });

    it("devolve gastos e metas do mês e do anterior em centavos, na ordem, e as categorias", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      const housing = await getAnyCategory("Moradia");
      const leisure = await getAnyCategory("Lazer");
      const current = await createCouplePlanningRow(coupleId, TEST_MONTH);
      await createCoupleExpenseRow(current.id, { name: "Luz", amountCents: 30_000, categoryId: housing.id, position: 1 });
      await createCoupleExpenseRow(current.id, { name: "Aluguel", amountCents: 250_000, categoryId: housing.id, position: 0 });
      await createCoupleExpenseRow(current.id, { name: "Cinema", amountCents: 20_000, categoryId: leisure.id, group: "free" });
      await createCoupleGoalRow(current.id, { name: "Viagem", amountCents: 100_000 });
      const previous = await createCouplePlanningRow(coupleId, "2026-10-01");
      await createCoupleGoalRow(previous.id, { name: "Reserva", amountCents: 5_000, categoryId: housing.id });

      for (const userId of [users.userA, users.userB]) {
        const data = await getCoupleExpensesStep(userId, TEST_MONTH);
        expect(data?.current.essentials.map((item) => [item.name, item.amountCents, item.categoryName])).toEqual([
          ["Aluguel", 250_000, "Moradia"],
          ["Luz", 30_000, "Moradia"],
        ]);
        expect(data?.current.free.map((item) => item.name)).toEqual(["Cinema"]);
        expect(data?.current.goals).toEqual([
          { name: "Viagem", amountCents: 100_000, categoryId: null, categoryName: null },
        ]);
        expect(data?.previous.goals.map((item) => item.name)).toEqual(["Reserva"]);
        expect(data?.previous.essentials).toEqual([]);
        expect(data?.categories.length).toBeGreaterThan(0);
      }
    });

    it("sem planejamento do casal no mês, as listas vêm vazias", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      const data = await getCoupleExpensesStep(users.userA, TEST_MONTH);
      expect(data?.current).toEqual({ essentials: [], free: [], goals: [] });
      expect(data?.previous).toEqual({ essentials: [], free: [], goals: [] });
    });
  });

  describe("getCoupleReview", () => {
    it("sem casal devolve null", async () => {
      await expect(getCoupleReview(users.userA, TEST_MONTH)).resolves.toBeNull();
    });

    it("divide o planejado pela renda (exemplo do design) e os dois membros veem os mesmos valores", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await createProfileRow(users.userA, { firstName: "Ana" });
      await createProfileRow(users.userB, { firstName: "Bruno" });
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000 });
      await createIncomeRow(users.userB, { name: "Freela", amountCents: 600_000 });
      const housing = await getAnyCategory("Moradia");
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 700_000, categoryId: housing.id });
      await createCoupleExpenseRow(planning.id, {
        name: "Cinema",
        amountCents: 182_000,
        categoryId: housing.id,
        group: "free",
      });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 200_000 });

      const seenByA = await getCoupleReview(users.userA, TEST_MONTH);
      expect(seenByA).toMatchObject({
        incomeTotalCents: 1_500_000,
        essentialsCents: 700_000,
        freeCents: 182_000,
        goalsCents: 200_000,
        plannedCents: 1_082_000,
        excessCents: 0,
      });
      expect(seenByA?.people.map((p) => [p.firstName, p.percent, p.shareCents, p.remainingCents])).toEqual([
        ["Ana", 60, 649_200, 250_800],
        ["Bruno", 40, 432_800, 167_200],
      ]);

      // O outro membro vê os mesmos valores, na ordem dele (logado primeiro)
      const seenByB = await getCoupleReview(users.userB, TEST_MONTH);
      expect(seenByB?.people.map((p) => [p.firstName, p.percent, p.shareCents, p.remainingCents])).toEqual([
        ["Bruno", 40, 432_800, 167_200],
        ["Ana", 60, 649_200, 250_800],
      ]);
    });

    it("planejado acima da renda devolve o excedente", async () => {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 100_000 });
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      await createCoupleGoalRow(planning.id, { name: "Carro", amountCents: 150_000 });
      const review = await getCoupleReview(users.userA, TEST_MONTH);
      expect(review?.excessCents).toBe(50_000);
      expect(review?.people[0].remainingCents).toBeLessThan(0);
    });
  });

  describe("getCouplePlanPageData (feature 017)", () => {
    async function seedCouple(incomes: [number, number]) {
      const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
      await createProfileRow(users.userA, { firstName: "Ana" });
      await createProfileRow(users.userB, { firstName: "Bruno" });
      if (incomes[0] > 0) await createIncomeRow(users.userA, { name: "Salário", amountCents: incomes[0] });
      if (incomes[1] > 0) await createIncomeRow(users.userB, { name: "Freela", amountCents: incomes[1] });
      const housing = await getAnyCategory("Moradia");
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 70_000, categoryId: housing.id });
      await createCoupleExpenseRow(planning.id, { name: "Cinema", amountCents: 30_000, categoryId: housing.id, group: "free" });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 50_000 });
    }

    it("casal 60/40: percent, presente e futuro de cada pessoa, somando os totais", async () => {
      await seedCouple([900_000, 600_000]);
      const data = await getCouplePlanPageData(users.userA, TEST_MONTH);
      const people = data!.split.people;
      expect(people.map((p) => [p.firstName, p.isMe, p.percent, p.presentCents, p.futureCents])).toEqual([
        ["Ana", true, 60, 60_000, 30_000],
        ["Bruno", false, 40, 40_000, 20_000],
      ]);
      expect(people[0].presentCents + people[1].presentCents).toBe(data!.essentialsCents + data!.freeCents);
      expect(people[0].futureCents + people[1].futureCents).toBe(data!.goalsCents);
    });

    it("o outro membro vê os mesmos valores, na ordem dele", async () => {
      await seedCouple([900_000, 600_000]);
      const data = await getCouplePlanPageData(users.userB, TEST_MONTH);
      expect(data!.split.people.map((p) => [p.firstName, p.percent])).toEqual([
        ["Bruno", 40],
        ["Ana", 60],
      ]);
    });

    it("renda zero nos dois: 50/50", async () => {
      await seedCouple([0, 0]);
      const data = await getCouplePlanPageData(users.userA, TEST_MONTH);
      expect(data!.split.people.map((p) => p.percent)).toEqual([50, 50]);
    });
  });
});
