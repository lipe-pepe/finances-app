import { revalidatePath } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createCoupleActualExpenseRow,
  createCoupleWithInvite,
  createCoupleExpenseRow,
  createCouplePlanningRow,
  createIncomeRow,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { getActualExpensesOfMonth } from "@/features/control/queries";
import { CONTROL_ROUTE, HOME_ROUTE } from "@/lib/app-routes";
import {
  createCoupleActualExpense,
  deleteCoupleActualExpense,
  updateCoupleActualExpense,
} from "@/features/couple-home/actions";
import { getCoupleHomeMonthData } from "@/features/couple-home/queries";

// Server Action do gasto do casal (feature 014, T030)

const VALID = { name: "Mercado", amount: "50", spentOn: "2026-11-09", part: "essentials" as const, locale: "pt-BR" as const };

describe("createCoupleActualExpense", () => {
  let users: TestUsers;
  let categoryId: string;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
    // "Hoje" fixo: 09/11/2026 em Brasília; só o Date é simulado, para não travar o Prisma
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-09T15:00:00Z"));
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    mockAuthenticatedUser(users.userA);
  });

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(createCoupleActualExpense({ ...VALID, categoryId })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await prisma.coupleActualExpense.count()).toBe(0);
  });

  it("sem casal devolve NOT_FOUND", async () => {
    await resetDatabase();
    await expect(createCoupleActualExpense({ ...VALID, categoryId })).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it.each([
    ["nome vazio", { name: "" }],
    ["valor zero", { amount: "0" }],
    ["parte education", { part: "education" as "free" }],
    ["data fora do mês atual", { spentOn: "2026-12-01" }],
  ])("recusa %s com VALIDATION", async (_label, override) => {
    const result = await createCoupleActualExpense({ ...VALID, categoryId, ...override });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await prisma.coupleActualExpense.count()).toBe(0);
  });

  it("recusa categoria inexistente", async () => {
    const result = await createCoupleActualExpense({
      ...VALID,
      categoryId: "00000000-0000-4000-8000-000000000000",
    });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });

  it("grava o casal e o autor da sessão, ignorando userId e coupleId do corpo", async () => {
    const forged = { ...VALID, categoryId, userId: users.userB, coupleId: "00000000-0000-4000-8000-000000000000" };
    const result = await createCoupleActualExpense(forged);
    expect(result.ok).toBe(true);
    const id = result.ok ? result.data.id : "";
    await expect(prisma.coupleActualExpense.findUnique({ where: { id } })).resolves.toMatchObject({
      coupleId,
      userId: users.userA,
      name: "Mercado",
      part: "essentials",
    });
    // Home, Controle individual (feature 015) e Controle do casal (feature 016)
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });

  it("revalida a Home e o Controle (feature 015, FR-023)", async () => {
    await createCoupleActualExpense({ ...VALID, categoryId });
    const routes = vi.mocked(revalidatePath).mock.calls.map(([route]) => route);
    expect(routes).toContain(HOME_ROUTE);
    expect(routes).toContain(CONTROL_ROUTE);
  });

  it("o gasto aparece só no Controle individual de quem registrou, com source couple (feature 015)", async () => {
    await createCoupleActualExpense({ ...VALID, categoryId });
    const forA = await getActualExpensesOfMonth(users.userA, TEST_MONTH);
    expect(forA).toHaveLength(1);
    expect(forA[0]).toMatchObject({ name: "Mercado", amountCents: 5_000, source: "couple" });
    await expect(getActualExpensesOfMonth(users.userB, TEST_MONTH)).resolves.toEqual([]);
  });

  it("os dois membros veem o gasto, atribuído a quem registrou", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 900_000 });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 600_000 });
    const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 1_000_000, categoryId });
    await createCoupleActualExpense({ ...VALID, categoryId });

    for (const viewer of [users.userA, users.userB]) {
      const data = await getCoupleHomeMonthData(viewer, TEST_MONTH, "2026-11-09");
      expect(data?.expenses).toEqual([
        { userId: users.userA, amountCents: 5000, spentOn: "2026-11-09", part: "essentials" },
      ]);
    }
  });
});

// Editar e apagar gastos do casal por qualquer membro (feature 016, FR-012 a FR-014)

const OTHER_COUPLE_ID = "00000000-0000-4000-8000-000000000000";

describe("updateCoupleActualExpense e deleteCoupleActualExpense", () => {
  let users: TestUsers;
  let categoryId: string;
  let coupleId: string;
  let expenseOfB: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-09T15:00:00Z"));
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    ({ id: expenseOfB } = await createCoupleActualExpenseRow(coupleId, users.userB, {
      name: "Cinema",
      amountCents: 3000,
      categoryId,
      spentOn: "2026-11-06",
      part: "free",
    }));
    mockAuthenticatedUser(users.userA);
  });

  const EDIT = { ...VALID, name: "Cinema com pipoca", amount: "45,50", part: "free" as const };

  describe("updateCoupleActualExpense", () => {
    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      await expect(updateCoupleActualExpense(expenseOfB, { ...EDIT, categoryId })).resolves.toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });

    it("id que não é uuid devolve NOT_FOUND", async () => {
      await expect(updateCoupleActualExpense("nao-e-uuid", { ...EDIT, categoryId })).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("usuário sem casal devolve NOT_FOUND", async () => {
      await resetDatabase();
      await expect(updateCoupleActualExpense(expenseOfB, { ...EDIT, categoryId })).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("quem não é membro do casal recebe NOT_FOUND e a linha continua igual", async () => {
      // B sai do casal: o gasto continua sendo do casal de A, e B não o alcança mais
      await prisma.coupleMember.delete({ where: { userId: users.userB } });
      mockAuthenticatedUser(users.userB);
      await expect(updateCoupleActualExpense(expenseOfB, { ...EDIT, categoryId })).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      await expect(prisma.coupleActualExpense.findUnique({ where: { id: expenseOfB } })).resolves.toMatchObject({
        name: "Cinema",
      });
    });

    it("dados inválidos devolvem VALIDATION e nada muda", async () => {
      const result = await updateCoupleActualExpense(expenseOfB, { ...EDIT, categoryId, amount: "0" });
      expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
      await expect(prisma.coupleActualExpense.findUnique({ where: { id: expenseOfB } })).resolves.toMatchObject({
        name: "Cinema",
      });
    });

    it("categoria inexistente devolve VALIDATION em categoryId", async () => {
      const result = await updateCoupleActualExpense(expenseOfB, {
        ...EDIT,
        categoryId: "00000000-0000-4000-8000-000000000000",
      });
      expect(result).toMatchObject({
        ok: false,
        error: { code: "VALIDATION", fieldErrors: { categoryId: expect.any(Array) } },
      });
    });

    it("um membro edita o gasto do outro; userId e coupleId originais ficam", async () => {
      const forged = { ...EDIT, categoryId, userId: users.userA, coupleId: OTHER_COUPLE_ID };
      await expect(updateCoupleActualExpense(expenseOfB, forged)).resolves.toEqual({
        ok: true,
        data: { id: expenseOfB },
      });
      await expect(prisma.coupleActualExpense.findUnique({ where: { id: expenseOfB } })).resolves.toMatchObject({
        name: "Cinema com pipoca",
        userId: users.userB,
        coupleId,
        part: "free",
      });
      const routes = vi.mocked(revalidatePath).mock.calls.map(([route]) => route);
      expect(routes).toEqual(expect.arrayContaining([HOME_ROUTE, CONTROL_ROUTE]));
    });
  });

  describe("deleteCoupleActualExpense", () => {
    it("sem sessão devolve UNAUTHENTICATED", async () => {
      mockAuthenticatedUser(null);
      await expect(deleteCoupleActualExpense(expenseOfB)).resolves.toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
      expect(await prisma.coupleActualExpense.count()).toBe(1);
    });

    it("quem não é membro recebe NOT_FOUND e a linha continua", async () => {
      await prisma.coupleMember.delete({ where: { userId: users.userB } });
      mockAuthenticatedUser(users.userB);
      await expect(deleteCoupleActualExpense(expenseOfB)).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      expect(await prisma.coupleActualExpense.count()).toBe(1);
    });

    it("id inexistente devolve NOT_FOUND", async () => {
      await expect(deleteCoupleActualExpense(OTHER_COUPLE_ID)).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
    });

    it("um membro apaga o gasto do outro", async () => {
      await expect(deleteCoupleActualExpense(expenseOfB)).resolves.toEqual({ ok: true, data: undefined });
      expect(await prisma.coupleActualExpense.count()).toBe(0);
      const routes = vi.mocked(revalidatePath).mock.calls.map(([route]) => route);
      expect(routes).toEqual(expect.arrayContaining([HOME_ROUTE, CONTROL_ROUTE]));
    });
  });

  // Mês fechado é somente leitura (feature 025, FR-004): "hoje" é 09/11/2026
  describe("mês fechado (feature 025)", () => {
    const CLOSED = { ok: false, error: { code: "CLOSED_MONTH" } };

    it("updateCoupleActualExpense devolve CLOSED_MONTH num gasto do mês anterior e não altera", async () => {
      const { id } = await createCoupleActualExpenseRow(coupleId, users.userB, {
        name: "Jantar de outubro",
        amountCents: 9000,
        categoryId,
        spentOn: "2026-10-18",
        part: "free",
      });
      await expect(
        updateCoupleActualExpense(id, { ...EDIT, categoryId, spentOn: "2026-11-02" }),
      ).resolves.toEqual(CLOSED);
      await expect(prisma.coupleActualExpense.findUnique({ where: { id } })).resolves.toMatchObject({
        name: "Jantar de outubro",
      });
    });

    it("deleteCoupleActualExpense devolve CLOSED_MONTH num gasto do mês anterior e não apaga", async () => {
      const { id } = await createCoupleActualExpenseRow(coupleId, users.userB, {
        name: "Jantar de outubro",
        amountCents: 9000,
        categoryId,
        spentOn: "2026-10-31",
        part: "free",
      });
      await expect(deleteCoupleActualExpense(id)).resolves.toEqual(CLOSED);
      expect(await prisma.coupleActualExpense.count()).toBe(2);
    });

    it("gasto do mês corrente continua editável e apagável", async () => {
      await expect(
        updateCoupleActualExpense(expenseOfB, { ...EDIT, categoryId, spentOn: "2026-11-02" }),
      ).resolves.toMatchObject({ ok: true });
      await expect(deleteCoupleActualExpense(expenseOfB)).resolves.toMatchObject({ ok: true });
    });
  });
});
