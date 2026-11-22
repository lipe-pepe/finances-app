import { revalidatePath } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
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
import { createCoupleActualExpense } from "@/features/couple-home/actions";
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
    // Home e Controle (o gasto aparece no Controle individual de quem registrou, feature 015)
    expect(revalidatePath).toHaveBeenCalledTimes(2);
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
