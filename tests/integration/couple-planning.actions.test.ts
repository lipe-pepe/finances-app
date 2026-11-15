import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createCoupleWithInvite,
  createCouplePlanningRow,
  createExpenseRow,
  createGoalRow,
  createIncomeRow,
  createTestUsers,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { saveCoupleIncomes } from "@/features/couple-planning/actions";

// Server Actions do planejamento do casal (feature 012). Cada bloco cobre uma action; a vez de
// cada uma chega com a sua história (US1: Receita, US2: Gastos, US3: Confirmação).

describe("planejamento do casal: Server Actions", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    mockAuthenticatedUser(users.userA);
  });

  afterEach(() => vi.useRealTimers());

  describe("saveCoupleIncomes", () => {
    const input = (overrides: Record<string, unknown> = {}) => ({
      month: TEST_MONTH,
      people: [
        { userId: users.userA, incomes: [{ name: "Salário", amountCents: 900_000 }] },
        { userId: users.userB, incomes: [{ name: "Freela", amountCents: 600_000 }] },
      ],
      ...overrides,
    });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      const result = await saveCoupleIncomes(input());
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });

    it("sem casal devolve NOT_FOUND", async () => {
      await resetDatabase();
      const result = await saveCoupleIncomes(input());
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("userId fora do casal devolve NOT_FOUND e nada muda", async () => {
      const outsider = "99999999-9999-4999-8999-999999999999";
      const result = await saveCoupleIncomes(
        input({
          people: [
            { userId: users.userA, incomes: [{ name: "Salário", amountCents: 100 }] },
            { userId: outsider, incomes: [{ name: "X", amountCents: 100 }] },
          ],
        }),
      );
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      expect(await prisma.income.count()).toBe(0);
      expect(await prisma.couplePlanning.count()).toBe(0);
    });

    it("o mesmo membro duas vezes devolve NOT_FOUND", async () => {
      const result = await saveCoupleIncomes(
        input({
          people: [
            { userId: users.userA, incomes: [{ name: "Salário", amountCents: 100 }] },
            { userId: users.userA, incomes: [] },
          ],
        }),
      );
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("renda total 0 devolve VALIDATION com incomeRequired", async () => {
      const result = await saveCoupleIncomes(
        input({
          people: [
            { userId: users.userA, incomes: [] },
            { userId: users.userB, incomes: [] },
          ],
        }),
      );
      expect(result).toEqual({
        ok: false,
        error: {
          code: "VALIDATION",
          fieldErrors: { incomes: ["couplePlanning.errors.incomeRequired"] },
        },
      });
    });

    it("nome vazio ou valor 0 devolve VALIDATION", async () => {
      for (const bad of [{ name: "  ", amountCents: 100 }, { name: "A", amountCents: 0 }]) {
        const result = await saveCoupleIncomes(
          input({
            people: [
              { userId: users.userA, incomes: [bad] },
              { userId: users.userB, incomes: [] },
            ],
          }),
        );
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION");
      }
    });

    it("mês diferente do atual devolve MONTH_CHANGED e nada muda", async () => {
      const result = await saveCoupleIncomes(input({ month: "2026-10-01" }));
      expect(result).toEqual({ ok: false, error: { code: "MONTH_CHANGED" } });
      expect(await prisma.income.count()).toBe(0);
    });

    it("substitui as rendas do mês dos dois membros, na ordem, sem tocar em outros dados", async () => {
      await createIncomeRow(users.userA, { name: "Antiga A", amountCents: 2_000 });
      await createIncomeRow(users.userB, { name: "Antiga B", amountCents: 1_000 });
      await createIncomeRow(users.userA, { name: "Mês passado", amountCents: 5_000, month: "2026-10-01" });
      const category = await getAnyCategory();
      await createExpenseRow(users.userA, { name: "Gasto", amountCents: 100, categoryId: category.id });
      await createGoalRow(users.userA, { name: "Meta", amountCents: 100 });
      await setAllocation(users.userA, { essentialPercentage: 40 });

      const result = await saveCoupleIncomes(
        input({
          people: [
            {
              userId: users.userA,
              incomes: [
                { name: "Primeiro", amountCents: 100 },
                { name: "Segundo", amountCents: 200 },
                { name: "Terceiro", amountCents: 300 },
              ],
            },
            { userId: users.userB, incomes: [{ name: "Freela", amountCents: 600_000 }] },
          ],
        }),
      );
      expect(result).toEqual({ ok: true, data: { month: TEST_MONTH } });

      const rowsA = await prisma.income.findMany({
        where: { userId: users.userA, month: TEST_MONTH_DATE },
        orderBy: { createdAt: "asc" },
      });
      expect(rowsA.map((row) => row.name)).toEqual(["Primeiro", "Segundo", "Terceiro"]);
      const rowsB = await prisma.income.findMany({ where: { userId: users.userB, month: TEST_MONTH_DATE } });
      expect(rowsB.map((row) => row.name)).toEqual(["Freela"]);
      // Outros meses, gastos, metas e divisão ficam como estavam
      expect(await prisma.income.count({ where: { month: new Date("2026-10-01") } })).toBe(1);
      expect(await prisma.expense.count()).toBe(1);
      expect(await prisma.goal.count()).toBe(1);
      expect(await prisma.allocation.count()).toBe(1);
    });

    it("cria o planejamento do casal com o carimbo da Receita, sem os outros carimbos", async () => {
      await saveCoupleIncomes(input());
      const planning = await prisma.couplePlanning.findUniqueOrThrow({
        where: { coupleId_month: { coupleId, month: TEST_MONTH_DATE } },
      });
      expect(planning.incomeSavedAt).not.toBeNull();
      expect(planning.expensesSavedAt).toBeNull();
      expect(planning.confirmedAt).toBeNull();
    });

    it("o parceiro (userB) consegue salvar a renda do userA", async () => {
      mockAuthenticatedUser(users.userB);
      const result = await saveCoupleIncomes(input());
      expect(result.ok).toBe(true);
      const rowsA = await prisma.income.findMany({ where: { userId: users.userA } });
      expect(rowsA.map((row) => row.name)).toEqual(["Salário"]);
    });

    it("salvar duas vezes com listas diferentes: vale a última", async () => {
      await saveCoupleIncomes(input());
      mockAuthenticatedUser(users.userB);
      await saveCoupleIncomes(
        input({
          people: [
            { userId: users.userA, incomes: [] },
            { userId: users.userB, incomes: [{ name: "Só B", amountCents: 700 }] },
          ],
        }),
      );
      const rows = await prisma.income.findMany({ where: { month: TEST_MONTH_DATE } });
      expect(rows.map((row) => row.name)).toEqual(["Só B"]);
      expect(await prisma.couplePlanning.count({ where: { coupleId } })).toBe(1);
    });

    it("salvar de novo depois de confirmado mantém a confirmação", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      await saveCoupleIncomes(input());
      const planning = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(planning.confirmedAt).not.toBeNull();
    });
  });
});
