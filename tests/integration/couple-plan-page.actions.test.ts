import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCoupleWithInvite,
  createCouplePlanningRow,
  createTestUsers,
  createThirdTestUser,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import {
  createCouplePlannedItem,
  deleteCouplePlannedItem,
  updateCouplePlannedItem,
} from "@/features/couple-planning/actions";
import type { CouplePlannedItemCreateInput } from "@/features/couple-planning/schemas";

// Página livre do casal (feature 015, T044): criar, editar e apagar itens depois da confirmação.

describe("página livre do casal: Server Actions por item", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;
  let planningId: string;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
    categoryId = (await getAnyCategory("Moradia")).id;
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    ({ id: planningId } = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true }));
    mockAuthenticatedUser(users.userA);
  });

  afterEach(() => vi.useRealTimers());

  describe("createCouplePlannedItem", () => {
    const input = (overrides: Partial<CouplePlannedItemCreateInput> = {}): CouplePlannedItemCreateInput => ({
      month: TEST_MONTH,
      group: "essentials",
      name: "Aluguel",
      amountCents: 250_000,
      categoryId,
      ...overrides,
    });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await createCouplePlannedItem(input())).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });

    it("cria nos três grupos, com position = maior + 1 dentro do grupo", async () => {
      await createCoupleExpenseRow(planningId, { name: "Antigo", amountCents: 1, categoryId, group: "essentials", position: 4 });
      await createCoupleGoalRow(planningId, { name: "Meta antiga", amountCents: 1, position: 2 });

      const essential = await createCouplePlannedItem(input());
      const free = await createCouplePlannedItem(input({ group: "free", name: "Cinema", amountCents: 20_000 }));
      const goal = await createCouplePlannedItem(
        input({ group: "goals", name: "Viagem", amountCents: 100_000, categoryId: null }),
      );
      expect(essential.ok && free.ok && goal.ok).toBe(true);

      const expenses = await prisma.coupleExpense.findMany({ where: { couplePlanningId: planningId } });
      expect(expenses.find((row) => row.name === "Aluguel")).toMatchObject({ group: "essentials", position: 5 });
      expect(expenses.find((row) => row.name === "Cinema")).toMatchObject({ group: "free", position: 0 });
      const goals = await prisma.coupleGoal.findMany({ where: { couplePlanningId: planningId } });
      expect(goals.find((row) => row.name === "Viagem")).toMatchObject({ position: 3 });
    });

    it("o parceiro vê o item criado", async () => {
      await createCouplePlannedItem(input());
      mockAuthenticatedUser(users.userB);
      const created = await createCouplePlannedItem(input({ name: "Condomínio" }));
      expect(created.ok).toBe(true);
      const names = (await prisma.coupleExpense.findMany({ where: { couplePlanningId: planningId } })).map((row) => row.name);
      expect(names.sort()).toEqual(["Aluguel", "Condomínio"]);
    });

    it("VALIDATION: categoria obrigatória em essenciais e livres, opcional em metas", async () => {
      for (const group of ["essentials", "free"] as const) {
        const result = await createCouplePlannedItem(input({ group, categoryId: null }));
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION");
      }
      expect((await createCouplePlannedItem(input({ group: "goals", categoryId: null }))).ok).toBe(true);
    });

    it("categoria inexistente devolve erro no campo categoryId", async () => {
      const result = await createCouplePlannedItem(input({ categoryId: "99999999-9999-4999-8999-999999999999" }));
      expect(result.ok).toBe(false);
      if (!result.ok && result.error.code === "VALIDATION") {
        expect(Object.keys(result.error.fieldErrors)).toContain("categoryId");
      }
    });

    it("MONTH_CHANGED quando o mês não é o atual", async () => {
      expect(await createCouplePlannedItem(input({ month: "2026-10-01" }))).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
    });

    it("sem casal devolve NOT_FOUND", async () => {
      mockAuthenticatedUser(userC);
      expect(await createCouplePlannedItem(input())).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("com o planejamento do casal ainda não confirmado devolve NOT_FOUND", async () => {
      await prisma.couplePlanning.update({ where: { id: planningId }, data: { confirmedAt: null } });
      expect(await createCouplePlannedItem(input())).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      expect(await prisma.coupleExpense.count({ where: { couplePlanningId: planningId } })).toBe(0);
    });
  });

  describe("updateCouplePlannedItem", () => {
    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      const result = await updateCouplePlannedItem({
        month: TEST_MONTH,
        group: "free",
        id: "11111111-1111-4111-8111-111111111111",
        name: "X",
        amountCents: 100,
      });
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });

    it("muda nome e valor nos três grupos, sem mexer na categoria nem na posição", async () => {
      const essential = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId, group: "essentials", position: 0 });
      const free = await createCoupleExpenseRow(planningId, { name: "Cinema", amountCents: 100, categoryId, group: "free", position: 0 });
      const goal = await createCoupleGoalRow(planningId, { name: "Viagem", amountCents: 100, position: 0 });
      for (const [group, id] of [
        ["essentials", essential.id],
        ["free", free.id],
        ["goals", goal.id],
      ] as const) {
        const result = await updateCouplePlannedItem({ month: TEST_MONTH, group, id, name: `Novo ${group}`, amountCents: 999 });
        expect(result.ok).toBe(true);
      }
      const row = await prisma.coupleExpense.findUniqueOrThrow({ where: { id: essential.id } });
      expect(row).toMatchObject({ name: "Novo essentials", categoryId, position: 0 });
      expect(row.amount.toString()).toBe("9.99");
      expect((await prisma.coupleGoal.findUniqueOrThrow({ where: { id: goal.id } })).name).toBe("Novo goals");
    });

    it("VALIDATION com nome vazio ou valor zero", async () => {
      const { id } = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId });
      for (const bad of [{ name: "" }, { amountCents: 0 }]) {
        const result = await updateCouplePlannedItem({ month: TEST_MONTH, group: "essentials", id, name: "Ok", amountCents: 100, ...bad });
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION");
      }
    });

    it("id de item de outro casal (ou de outro grupo) devolve NOT_FOUND e nada muda", async () => {
      const other = await createThirdPairPlanning();
      const foreign = await createCoupleExpenseRow(other, { name: "De outro casal", amountCents: 100, categoryId });
      const result = await updateCouplePlannedItem({ month: TEST_MONTH, group: "essentials", id: foreign.id, name: "Invadido", amountCents: 1 });
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      expect((await prisma.coupleExpense.findUniqueOrThrow({ where: { id: foreign.id } })).name).toBe("De outro casal");

      const own = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId, group: "essentials" });
      const wrongGroup = await updateCouplePlannedItem({ month: TEST_MONTH, group: "free", id: own.id, name: "X", amountCents: 1 });
      expect(wrongGroup).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("MONTH_CHANGED, sem casal e não confirmado", async () => {
      const { id } = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId });
      const base = { group: "essentials" as const, id, name: "X", amountCents: 100 };
      expect(await updateCouplePlannedItem({ ...base, month: "2026-10-01" })).toEqual({ ok: false, error: { code: "MONTH_CHANGED" } });
      await prisma.couplePlanning.update({ where: { id: planningId }, data: { confirmedAt: null } });
      expect(await updateCouplePlannedItem({ ...base, month: TEST_MONTH })).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      mockAuthenticatedUser(userC);
      expect(await updateCouplePlannedItem({ ...base, month: TEST_MONTH })).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });
  });

  describe("deleteCouplePlannedItem", () => {
    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      const result = await deleteCouplePlannedItem({
        month: TEST_MONTH,
        group: "free",
        id: "11111111-1111-4111-8111-111111111111",
      });
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });

    it("apaga nos três grupos", async () => {
      const essential = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId, group: "essentials" });
      const free = await createCoupleExpenseRow(planningId, { name: "Cinema", amountCents: 100, categoryId, group: "free" });
      const goal = await createCoupleGoalRow(planningId, { name: "Viagem", amountCents: 100 });
      for (const [group, id] of [
        ["essentials", essential.id],
        ["free", free.id],
        ["goals", goal.id],
      ] as const) {
        expect((await deleteCouplePlannedItem({ month: TEST_MONTH, group, id })).ok).toBe(true);
      }
      expect(await prisma.coupleExpense.count({ where: { couplePlanningId: planningId } })).toBe(0);
      expect(await prisma.coupleGoal.count({ where: { couplePlanningId: planningId } })).toBe(0);
    });

    it("id de item de outro casal devolve NOT_FOUND e o item continua lá", async () => {
      const other = await createThirdPairPlanning();
      const foreign = await createCoupleExpenseRow(other, { name: "De outro casal", amountCents: 100, categoryId });
      expect(await deleteCouplePlannedItem({ month: TEST_MONTH, group: "essentials", id: foreign.id })).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      expect(await prisma.coupleExpense.count({ where: { id: foreign.id } })).toBe(1);
    });

    it("MONTH_CHANGED, sem casal e não confirmado", async () => {
      const { id } = await createCoupleExpenseRow(planningId, { name: "Aluguel", amountCents: 100, categoryId });
      const base = { group: "essentials" as const, id };
      expect(await deleteCouplePlannedItem({ ...base, month: "2026-10-01" })).toEqual({ ok: false, error: { code: "MONTH_CHANGED" } });
      await prisma.couplePlanning.update({ where: { id: planningId }, data: { confirmedAt: null } });
      expect(await deleteCouplePlannedItem({ ...base, month: TEST_MONTH })).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      mockAuthenticatedUser(userC);
      expect(await deleteCouplePlannedItem({ ...base, month: TEST_MONTH })).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });
  });

  /** Planejamento confirmado de um segundo casal (o terceiro usuário e um quarto), para os testes de dono. */
  async function createThirdPairPlanning(): Promise<string> {
    const other = await prisma.couple.create({ data: {}, select: { id: true } });
    const { id } = await createCouplePlanningRow(other.id, TEST_MONTH, { confirmed: true });
    return id;
  }
});
