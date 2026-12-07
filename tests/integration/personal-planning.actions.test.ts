import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createCoupleWithInvite,
  createExpenseRow,
  createGoalRow,
  createIncomeRow,
  createPersonalPlanningRow,
  createListItemRow,
  getAnyCategory,
  createTestUsers,
  freezeTestClock,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import {
  confirmPersonalPlanning,
  savePersonalIncome,
  savePersonalPlannedExpenses,
} from "@/features/personal-planning/actions";

// Server Actions do planejamento individual (feature 015, contracts/server-actions.md).

async function readPlanning(userId: string) {
  return prisma.personalPlanning.findUnique({
    where: { userId_month: { userId, month: TEST_MONTH_DATE } },
  });
}

describe("planejamento individual: Server Actions", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  afterEach(() => vi.useRealTimers());

  describe("savePersonalIncome", () => {
    const input = (overrides: Record<string, unknown> = {}) => ({
      month: TEST_MONTH,
      incomes: [
        { name: "Salário", amountCents: 500_000 },
        { name: "Freela", amountCents: 100_000 },
      ],
      presentPercentage: 70,
      freePercentage: 20,
      ...overrides,
    });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await savePersonalIncome(input())).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });

    it("substitui os ganhos do mês na ordem da tela, grava a divisão e carimba a etapa", async () => {
      await createIncomeRow(users.userA, { name: "Antigo", amountCents: 1, planned: false });
      expect(await savePersonalIncome(input())).toEqual({ ok: true, data: { month: TEST_MONTH } });

      const incomes = await prisma.income.findMany({
        where: { userId: users.userA, month: TEST_MONTH_DATE },
        orderBy: { createdAt: "asc" },
      });
      expect(incomes.map((row) => row.name)).toEqual(["Salário", "Freela"]);
      const allocation = await prisma.allocation.findUnique({
        where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } },
      });
      expect(allocation).toMatchObject({ essentialPercentage: 70, freePercentage: 20 });
      const planning = await readPlanning(users.userA);
      expect(planning?.incomeSavedAt).not.toBeNull();
      expect(planning?.confirmedAt).toBeNull();
    });

    it("VALIDATION com renda zero ou item inválido, sem mudar nada", async () => {
      await createIncomeRow(users.userA, { name: "Antigo", amountCents: 1, planned: false });
      for (const bad of [input({ incomes: [] }), input({ incomes: [{ name: "", amountCents: 100 }] })]) {
        const result = await savePersonalIncome(bad);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION");
      }
      expect(await prisma.income.count({ where: { userId: users.userA } })).toBe(1);
    });

    it("MONTH_CHANGED quando o mês não é o atual", async () => {
      expect(await savePersonalIncome(input({ month: "2026-10-01" }))).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
    });

    it("HAS_COUPLE com casal formado, sem gravar nada", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      expect(await savePersonalIncome(input())).toEqual({ ok: false, error: { code: "HAS_COUPLE" } });
      expect(await prisma.income.count({ where: { userId: users.userA } })).toBe(0);
    });

    it("ALREADY_CONFIRMED com o mês confirmado, sem mudar os ganhos", async () => {
      await createIncomeRow(users.userA, { name: "Antigo", amountCents: 1 });
      expect(await savePersonalIncome(input())).toEqual({ ok: false, error: { code: "ALREADY_CONFIRMED" } });
      const incomes = await prisma.income.findMany({ where: { userId: users.userA } });
      expect(incomes.map((row) => row.name)).toEqual(["Antigo"]);
    });

    it("não toca nos dados de outro usuário", async () => {
      await createIncomeRow(users.userB, { name: "De B", amountCents: 100, planned: false });
      await savePersonalIncome(input());
      const other = await prisma.income.findMany({ where: { userId: users.userB } });
      expect(other.map((row) => row.name)).toEqual(["De B"]);
    });
  });

  describe("savePersonalPlannedExpenses", () => {
    let categoryId: string;
    const input = (overrides: Record<string, unknown> = {}) => ({
      month: TEST_MONTH,
      essentials: [{ name: "Aluguel", amountCents: 200_000, categoryId }],
      free: [{ name: "Cinema", amountCents: 50_000, categoryId }],
      goals: [{ name: "Viagem", amountCents: 100_000, categoryId: null }],
      ...overrides,
    });

    beforeEach(async () => {
      categoryId = (await getAnyCategory()).id;
      // Receita salva (etapa 1), ainda sem confirmar
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true });
    });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await savePersonalPlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });

    it("substitui gastos (com a parte) e metas do mês e carimba a etapa", async () => {
      await createExpenseRow(users.userA, { name: "Antigo", amountCents: 1, categoryId });
      await createGoalRow(users.userA, { name: "Meta antiga", amountCents: 1 });
      expect(await savePersonalPlannedExpenses(input())).toEqual({ ok: true, data: { month: TEST_MONTH } });

      const expenses = await prisma.expense.findMany({
        where: { userId: users.userA, month: TEST_MONTH_DATE },
        orderBy: { createdAt: "asc" },
      });
      expect(expenses.map((row) => [row.name, row.part])).toEqual([
        ["Aluguel", "essentials"],
        ["Cinema", "free"],
      ]);
      const goals = await prisma.goal.findMany({ where: { userId: users.userA, month: TEST_MONTH_DATE } });
      expect(goals.map((row) => row.name)).toEqual(["Viagem"]);
      expect((await readPlanning(users.userA))?.expensesSavedAt).not.toBeNull();
    });

    it("aceita listas vazias", async () => {
      expect((await savePersonalPlannedExpenses(input({ essentials: [], free: [], goals: [] }))).ok).toBe(true);
    });

    it("VALIDATION sem categoria em um gasto", async () => {
      const result = await savePersonalPlannedExpenses(
        input({ essentials: [{ name: "Aluguel", amountCents: 100, categoryId: "" }] }),
      );
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("VALIDATION");
    });

    it("categoria inexistente devolve erro no campo categoryId", async () => {
      const result = await savePersonalPlannedExpenses(
        input({
          essentials: [{ name: "Aluguel", amountCents: 100, categoryId: "99999999-9999-4999-8999-999999999999" }],
        }),
      );
      expect(result.ok).toBe(false);
      if (!result.ok && result.error.code === "VALIDATION") {
        expect(Object.keys(result.error.fieldErrors)).toContain("categoryId");
      }
    });

    it("MONTH_CHANGED, HAS_COUPLE e ALREADY_CONFIRMED", async () => {
      expect(await savePersonalPlannedExpenses(input({ month: "2026-10-01" }))).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
      await createPersonalPlanningRow(users.userA, TEST_MONTH);
      expect(await savePersonalPlannedExpenses(input())).toEqual({
        ok: false,
        error: { code: "ALREADY_CONFIRMED" },
      });
      await prisma.personalPlanning.deleteMany({ where: { userId: users.userA } });
      await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true });
      await createCoupleWithInvite(users.userA, users.userB);
      expect(await savePersonalPlannedExpenses(input())).toEqual({ ok: false, error: { code: "HAS_COUPLE" } });
    });

    it("sem a Receita salva devolve NOT_FOUND", async () => {
      await prisma.personalPlanning.deleteMany({ where: { userId: users.userA } });
      expect(await savePersonalPlannedExpenses(input())).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("não toca nos dados de outro usuário", async () => {
      await createExpenseRow(users.userB, { name: "De B", amountCents: 100, categoryId });
      await savePersonalPlannedExpenses(input());
      const other = await prisma.expense.findMany({ where: { userId: users.userB } });
      expect(other.map((row) => row.name)).toEqual(["De B"]);
    });

    describe("desejo de origem nos gastos livres (feature 021, T028)", () => {
      it("grava o wish_id do item livre", async () => {
        const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12_000 });
        const free = [{ name: "Camisa", amountCents: 12_000, categoryId, listItemId: wish.id }];
        expect((await savePersonalPlannedExpenses(input({ free }))).ok).toBe(true);
        const row = await prisma.expense.findFirstOrThrow({ where: { userId: users.userA, part: "free" } });
        expect(row.listItemId).toBe(wish.id);
      });

      it("desejo de outro usuário devolve LIST_ITEM_NOT_FOUND sem gravar", async () => {
        const wish = await createListItemRow(users.userB, { name: "Camisa", amountCents: 12_000 });
        const free = [{ name: "Camisa", amountCents: 12_000, categoryId, listItemId: wish.id }];
        expect(await savePersonalPlannedExpenses(input({ free }))).toEqual({
          ok: false,
          error: { code: "LIST_ITEM_NOT_FOUND" },
        });
        expect(await prisma.expense.count({ where: { userId: users.userA } })).toBe(0);
      });

      it("listItemId repetido devolve VALIDATION", async () => {
        const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12_000 });
        const item = { name: "Camisa", amountCents: 12_000, categoryId, listItemId: wish.id };
        const result = await savePersonalPlannedExpenses(input({ free: [item, item] }));
        expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
      });

      it("listItemId em essentials é recusado", async () => {
        const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12_000 });
        const essentials = [{ name: "Camisa", amountCents: 12_000, categoryId, listItemId: wish.id }];
        const result = await savePersonalPlannedExpenses(input({ essentials }));
        expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
      });

      it("salvar de novo (recria os itens) mantém a origem", async () => {
        const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12_000 });
        const free = [{ name: "Camisa", amountCents: 12_000, categoryId, listItemId: wish.id }];
        expect((await savePersonalPlannedExpenses(input({ free }))).ok).toBe(true);
        expect((await savePersonalPlannedExpenses(input({ free }))).ok).toBe(true);
        const rows = await prisma.expense.findMany({ where: { userId: users.userA, part: "free" } });
        expect(rows.map((row) => row.listItemId)).toEqual([wish.id]);
      });
    });
  });

  describe("confirmPersonalPlanning", () => {
    const input = (overrides: Record<string, unknown> = {}) => ({ month: TEST_MONTH, ...overrides });

    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      expect(await confirmPersonalPlanning(input())).toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });

    it("mês diferente do atual devolve MONTH_CHANGED", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000, planned: false });
      expect(await confirmPersonalPlanning(input({ month: "2026-10-01" }))).toEqual({
        ok: false,
        error: { code: "MONTH_CHANGED" },
      });
    });

    it("mês inválido devolve VALIDATION", async () => {
      const result = await confirmPersonalPlanning(input({ month: "2026-11-15" }));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("VALIDATION");
    });

    it("renda zero devolve INCOME_REQUIRED e não grava nada", async () => {
      expect(await confirmPersonalPlanning(input())).toEqual({
        ok: false,
        error: { code: "INCOME_REQUIRED" },
      });
      expect(await readPlanning(users.userA)).toBeNull();
    });

    it("com renda, grava confirmed_at e preenche os carimbos nulos", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      expect(await confirmPersonalPlanning(input())).toEqual({ ok: true, data: { month: TEST_MONTH } });
      const row = await readPlanning(users.userA);
      expect(row?.confirmedAt).not.toBeNull();
      expect(row?.incomeSavedAt).not.toBeNull();
      expect(row?.expensesSavedAt).not.toBeNull();
    });

    it("com casal formado também confirma (caminho da página Planejamento)", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      expect((await confirmPersonalPlanning(input())).ok).toBe(true);
      expect((await readPlanning(users.userA))?.confirmedAt).not.toBeNull();
    });

    it("confirmar de novo não muda confirmed_at (idempotente)", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await confirmPersonalPlanning(input());
      const first = (await readPlanning(users.userA))!.confirmedAt!;
      vi.setSystemTime(new Date("2026-11-14T15:00:00Z"));
      expect((await confirmPersonalPlanning(input())).ok).toBe(true);
      expect((await readPlanning(users.userA))!.confirmedAt).toEqual(first);
    });

    it("mantém os carimbos de etapa já gravados", async () => {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true });
      const before = (await readPlanning(users.userA))!.incomeSavedAt!;
      await confirmPersonalPlanning(input());
      const after = (await readPlanning(users.userA))!;
      expect(after.incomeSavedAt).toEqual(before);
      expect(after.expensesSavedAt).not.toBeNull();
      expect(after.confirmedAt).not.toBeNull();
    });

    it("só confirma o próprio planejamento, nunca o do parceiro", async () => {
      await createCoupleWithInvite(users.userA, users.userB);
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 500_000, planned: false });
      await createIncomeRow(users.userB, { name: "Salário B", amountCents: 300_000, planned: false });
      await confirmPersonalPlanning(input());
      expect(await readPlanning(users.userB)).toBeNull();
    });
  });
});
