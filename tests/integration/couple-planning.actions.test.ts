import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createCoupleWithInvite,
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  createCoupleListItemRow,
  createExpenseRow,
  createGoalRow,
  createIncomeRow,
  createTestUsers,
  createListItemRow,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import {
  confirmCouplePlanning,
  saveCoupleIncomes,
  saveCouplePlannedExpenses,
} from "@/features/couple-planning/actions";
import { getCouplePlanningStatus } from "@/features/couple-planning/queries";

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

  describe("mês confirmado fecha o fluxo (feature 015, FR-015b)", () => {
    const incomes = () => ({
      month: TEST_MONTH,
      people: [
        { userId: users.userA, incomes: [{ name: "Salário", amountCents: 900_000 }] },
        { userId: users.userB, incomes: [{ name: "Freela", amountCents: 600_000 }] },
      ],
    });

    it("saveCoupleIncomes devolve ALREADY_CONFIRMED e não muda nada", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      await createIncomeRow(users.userA, { name: "Antigo", amountCents: 1 });
      expect(await saveCoupleIncomes(incomes())).toEqual({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
      const rows = await prisma.income.findMany({ where: { userId: users.userA } });
      expect(rows.map((row) => row.name)).toEqual(["Antigo"]);
    });

    it("saveCouplePlannedExpenses devolve ALREADY_CONFIRMED e não muda nada", async () => {
      const category = await getAnyCategory("Moradia");
      const { id } = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      await createCoupleExpenseRow(id, { group: "essentials", name: "Aluguel", amountCents: 1, categoryId: category.id, position: 0 });
      const result = await saveCouplePlannedExpenses({
        month: TEST_MONTH,
        essentials: [],
        free: [],
        goals: [],
      });
      expect(result).toEqual({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
      expect(await prisma.coupleExpense.count({ where: { couplePlanningId: id } })).toBe(1);
    });

    it("antes da confirmação, saveCouplePlannedExpenses continua salvando", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      const result = await saveCouplePlannedExpenses({ month: TEST_MONTH, essentials: [], free: [], goals: [] });
      expect(result.ok).toBe(true);
    });
  });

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

    it("salvar depois de confirmado é recusado e mantém a confirmação (feature 015)", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      expect(await saveCoupleIncomes(input())).toEqual({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
      const planning = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(planning.confirmedAt).not.toBeNull();
    });
  });

  describe("saveCouplePlannedExpenses", () => {
    let categoryId: string;
    let otherCategoryId: string;

    beforeEach(async () => {
      categoryId = (await getAnyCategory("Moradia")).id;
      otherCategoryId = (await getAnyCategory("Lazer")).id;
    });

    const input = (overrides: Record<string, unknown> = {}) => ({
      month: TEST_MONTH,
      essentials: [{ name: "Aluguel", amountCents: 250_000, categoryId }],
      free: [{ name: "Cinema", amountCents: 20_000, categoryId: otherCategoryId }],
      goals: [{ name: "Viagem", amountCents: 100_000, categoryId: null }],
      ...overrides,
    });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await saveCouplePlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });

    it("sem casal devolve NOT_FOUND", async () => {
      await resetDatabase();
      expect(await saveCouplePlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("com a Receita ainda não salva devolve NOT_FOUND", async () => {
      expect(await saveCouplePlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      await createCouplePlanningRow(coupleId, TEST_MONTH);
      expect(await saveCouplePlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("categoria inexistente devolve VALIDATION e nada muda", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      const result = await saveCouplePlannedExpenses(
        input({
          essentials: [{ name: "X", amountCents: 100, categoryId: "99999999-9999-4999-8999-999999999999" }],
        }),
      );
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("VALIDATION");
      expect(await prisma.coupleExpense.count()).toBe(0);
    });

    it("mês diferente do atual devolve MONTH_CHANGED", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      expect(await saveCouplePlannedExpenses(input({ month: "2026-12-01" }))).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
    });

    it("aceita listas vazias e grava o carimbo dos Gastos", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      const result = await saveCouplePlannedExpenses(input({ essentials: [], free: [], goals: [] }));
      expect(result).toEqual({ ok: true, data: { month: TEST_MONTH } });
      const planning = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(planning.expensesSavedAt).not.toBeNull();
    });

    it("substitui gastos e metas na ordem, sem mudar a confirmação nem os dados individuais", async () => {
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      await createCoupleExpenseRow(planning.id, { name: "Antigo", amountCents: 1, categoryId });
      await createCoupleGoalRow(planning.id, { name: "Meta antiga", amountCents: 1 });
      await createExpenseRow(users.userA, { name: "Individual", amountCents: 100, categoryId });
      await createGoalRow(users.userB, { name: "Meta individual", amountCents: 100 });
      await setAllocation(users.userA, { essentialPercentage: 40 });

      const result = await saveCouplePlannedExpenses(
        input({
          essentials: [
            { name: "Aluguel", amountCents: 250_000, categoryId },
            { name: "Luz", amountCents: 30_000, categoryId },
          ],
          free: [{ name: "Cinema", amountCents: 20_000, categoryId: otherCategoryId }],
          goals: [
            { name: "Viagem", amountCents: 100_000, categoryId: null },
            { name: "Reserva", amountCents: 50_000, categoryId },
          ],
        }),
      );
      expect(result.ok).toBe(true);

      const expenses = await prisma.coupleExpense.findMany({ orderBy: [{ group: "asc" }, { position: "asc" }] });
      expect(expenses.map((row) => [row.group, row.name, row.position])).toEqual([
        ["essentials", "Aluguel", 0],
        ["essentials", "Luz", 1],
        ["free", "Cinema", 0],
      ]);
      const goals = await prisma.coupleGoal.findMany({ orderBy: { position: "asc" } });
      expect(goals.map((row) => [row.name, row.categoryId])).toEqual([
        ["Viagem", null],
        ["Reserva", categoryId],
      ]);
      const saved = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(saved.expensesSavedAt).not.toBeNull();
      expect(saved.confirmedAt).toBeNull();
      // O Planejamento individual não muda (FR-016b)
      expect(await prisma.expense.count()).toBe(1);
      expect(await prisma.goal.count()).toBe(1);
      expect(await prisma.allocation.count()).toBe(1);
    });

    it("depois de confirmado, salvar é recusado e mantém a confirmação (feature 015)", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      expect(await saveCouplePlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "ALREADY_CONFIRMED" },
      });
      const planning = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(planning.confirmedAt).not.toBeNull();
    });

    it("o outro membro salva por cima: vale o último", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      await saveCouplePlannedExpenses(input());
      mockAuthenticatedUser(users.userB);
      await saveCouplePlannedExpenses(
        input({ essentials: [{ name: "Só B", amountCents: 5, categoryId }], free: [], goals: [] }),
      );
      expect((await prisma.coupleExpense.findMany()).map((row) => row.name)).toEqual(["Só B"]);
      expect(await prisma.coupleGoal.count()).toBe(0);
    });

    it("apagar categoria em uso por gasto do casal falha; por meta, deixa a categoria nula", async () => {
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      const usedByExpense = await prisma.category.create({ data: { name: "Categoria do gasto (teste)" } });
      const usedByGoal = await prisma.category.create({ data: { name: "Categoria da meta (teste)" } });
      await createCoupleExpenseRow(planning.id, { name: "Gasto", amountCents: 1, categoryId: usedByExpense.id });
      const goal = await createCoupleGoalRow(planning.id, { name: "Meta", amountCents: 1, categoryId: usedByGoal.id });

      await expect(prisma.category.delete({ where: { id: usedByExpense.id } })).rejects.toThrow();
      await prisma.category.delete({ where: { id: usedByGoal.id } });
      expect((await prisma.coupleGoal.findUniqueOrThrow({ where: { id: goal.id } })).categoryId).toBeNull();

      await prisma.coupleExpense.deleteMany();
      await prisma.category.delete({ where: { id: usedByExpense.id } });
    });

    describe("desejo de origem nos gastos livres (feature 021, T048)", () => {
      it("grava o couple_wish_id do item livre", async () => {
        await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
        const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100_000 });
        const free = [{ name: "Sofá", amountCents: 100_000, categoryId: otherCategoryId, listItemId: wish.id }];
        expect((await saveCouplePlannedExpenses(input({ free }))).ok).toBe(true);
        const row = await prisma.coupleExpense.findFirstOrThrow({ where: { group: "free" } });
        expect(row.coupleListItemId).toBe(wish.id);
      });

      it("desejo de outro casal ou individual devolve LIST_ITEM_NOT_FOUND", async () => {
        await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
        const foreign = await prisma.couple.create({ data: {}, select: { id: true } });
        const otherCoupleWish = await createCoupleListItemRow(foreign.id, { name: "Alheio", amountCents: 100 });
        const individualWish = await createListItemRow(users.userA, { name: "Meu", amountCents: 100 });
        for (const listItemId of [otherCoupleWish.id, individualWish.id]) {
          const free = [{ name: "X", amountCents: 100, categoryId: otherCategoryId, listItemId }];
          expect(await saveCouplePlannedExpenses(input({ free }))).toEqual({
            ok: false,
            error: { code: "LIST_ITEM_NOT_FOUND" },
          });
        }
        expect(await prisma.coupleExpense.count()).toBe(0);
      });

      it("listItemId repetido devolve VALIDATION", async () => {
        await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
        const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100_000 });
        const item = { name: "Sofá", amountCents: 100_000, categoryId: otherCategoryId, listItemId: wish.id };
        const result = await saveCouplePlannedExpenses(input({ free: [item, item] }));
        expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
      });
    });
  });

  describe("confirmCouplePlanning", () => {
    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await confirmCouplePlanning({ month: TEST_MONTH })).toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });

    it("sem casal devolve NOT_FOUND", async () => {
      await resetDatabase();
      expect(await confirmCouplePlanning({ month: TEST_MONTH })).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("com alguma etapa não salva devolve NOT_FOUND", async () => {
      expect((await confirmCouplePlanning({ month: TEST_MONTH })).ok).toBe(false);
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      expect(await confirmCouplePlanning({ month: TEST_MONTH })).toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("mês diferente do atual devolve MONTH_CHANGED", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      expect(await confirmCouplePlanning({ month: "2026-12-01" })).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
    });

    it("grava a confirmação, que não muda ao confirmar de novo", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      expect(await confirmCouplePlanning({ month: TEST_MONTH })).toEqual({ ok: true, data: { month: TEST_MONTH } });
      const first = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(first.confirmedAt).not.toBeNull();

      vi.setSystemTime(new Date("2026-11-13T18:00:00Z"));
      mockAuthenticatedUser(users.userB);
      expect((await confirmCouplePlanning({ month: TEST_MONTH })).ok).toBe(true);
      const second = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(second.confirmedAt?.getTime()).toBe(first.confirmedAt?.getTime());
    });

    it("depois de confirmado, salvar Receita ou Gastos mantém a confirmação", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
      const before = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      await saveCoupleIncomes({
        month: TEST_MONTH,
        people: [
          { userId: users.userA, incomes: [{ name: "Salário", amountCents: 100 }] },
          { userId: users.userB, incomes: [] },
        ],
      });
      await saveCouplePlannedExpenses({ month: TEST_MONTH, essentials: [], free: [], goals: [] });
      const after = await prisma.couplePlanning.findFirstOrThrow({ where: { coupleId } });
      expect(after.confirmedAt?.getTime()).toBe(before.confirmedAt?.getTime());
    });

    it("o status da aba Casal passa a confirmado", async () => {
      await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true, expensesSaved: true });
      await expect(getCouplePlanningStatus(users.userA, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        confirmed: false,
      });
      await confirmCouplePlanning({ month: TEST_MONTH });
      await expect(getCouplePlanningStatus(users.userA, TEST_MONTH)).resolves.toEqual({
        month: TEST_MONTH,
        confirmed: true,
      });
    });
  });
});
