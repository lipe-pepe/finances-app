import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleActualExpenseRow,
  createCoupleExpenseRow,
  createCouplePlanningRow,
  createCoupleWithInvite,
  createIncomeRow,
  createProfileRow,
  createTestUsers,
  createThirdTestUser,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser, mockSignupMonth } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import {
  dismissMonthClosing,
  markCoupleSettlement,
  undoCoupleSettlement,
} from "@/features/month-closing/actions";
import { HOME_ROUTE } from "@/lib/app-routes";

// Actions do Fechamento do mês (feature 025, T035 e T039). "Hoje" é 13/11/2026: o mês fechado é
// outubro e o mês anterior ao corrente também. Estes testes precisam de banco de teste.

const NOT_FOUND = { ok: false, error: { code: "NOT_FOUND" } };
const UNAUTHENTICATED = { ok: false, error: { code: "UNAUTHENTICATED" } };
const CLOSED = "2026-10-01";

describe("markCoupleSettlement e undoCoupleSettlement", () => {
  let users: TestUsers;
  let categoryId: string;
  let coupleId: string;

  /** Casal 60/40 com planejamento de outubro de R$ 3.000,00; só B passou da parte (R$ 1.300,00). */
  async function seedDebt(month = CLOSED) {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 600_000, month });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 400_000, month });
    const planning = await createCouplePlanningRow(coupleId, month, { confirmed: true });
    await createCoupleExpenseRow(planning.id, { name: "Contas", amountCents: 300_000, categoryId });
    await createCoupleActualExpenseRow(coupleId, users.userB, {
      name: "Reforma",
      amountCents: 250_000,
      categoryId,
      spentOn: month.replace("-01", "-10"),
    });
  }

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockSignupMonth("2026-07-01");
    mockAuthenticatedUser(users.userA);
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createProfileRow(users.userA, { firstName: "Ana", color: "pink" });
    await createProfileRow(users.userB, { firstName: "Bruno", color: "green" });
  });

  afterEach(() => vi.useRealTimers());

  it("sem sessão devolve UNAUTHENTICATED nas duas", async () => {
    mockAuthenticatedUser(null);
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toEqual(UNAUTHENTICATED);
    await expect(undoCoupleSettlement({ month: CLOSED })).resolves.toEqual(UNAUTHENTICATED);
  });

  it("marca o acerto, revalida a Home e grava uma linha para o casal", async () => {
    await seedDebt();
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toEqual({ ok: true, data: undefined });
    const rows = await prisma.coupleSettlement.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].coupleId).toBe(coupleId);
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith(HOME_ROUTE, "page");
  });

  it("a outra pessoa do casal desfaz o que a primeira marcou", async () => {
    await seedDebt();
    await markCoupleSettlement({ month: CLOSED });
    mockAuthenticatedUser(users.userB);
    await expect(undoCoupleSettlement({ month: CLOSED })).resolves.toMatchObject({ ok: true });
    expect(await prisma.coupleSettlement.count()).toBe(0);
  });

  it("marcar ou desfazer de novo é idempotente", async () => {
    await seedDebt();
    await markCoupleSettlement({ month: CLOSED });
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toMatchObject({ ok: true });
    expect(await prisma.coupleSettlement.count()).toBe(1);
    await undoCoupleSettlement({ month: CLOSED });
    await expect(undoCoupleSettlement({ month: CLOSED })).resolves.toMatchObject({ ok: true });
    expect(await prisma.coupleSettlement.count()).toBe(0);
  });

  it.each([
    ["mês corrente", "2026-11-01"],
    ["mês futuro", "2026-12-01"],
    ["anterior ao cadastro", "2026-06-01"],
    ["fora do formato", "2026-10-15"],
    ["texto", "outubro"],
  ])("mês inválido (%s) devolve NOT_FOUND", async (_label, month) => {
    await seedDebt();
    await expect(markCoupleSettlement({ month })).resolves.toEqual(NOT_FOUND);
    await expect(undoCoupleSettlement({ month })).resolves.toEqual(NOT_FOUND);
    expect(await prisma.coupleSettlement.count()).toBe(0);
  });

  it("entrada que não é objeto devolve NOT_FOUND", async () => {
    await expect(markCoupleSettlement(null)).resolves.toEqual(NOT_FOUND);
    await expect(markCoupleSettlement({ month: 5 })).resolves.toEqual(NOT_FOUND);
  });

  it("sem casal devolve NOT_FOUND", async () => {
    await seedDebt();
    await prisma.coupleMember.deleteMany();
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toEqual(NOT_FOUND);
  });

  it("sem planejamento do casal confirmado no mês devolve NOT_FOUND", async () => {
    await createCouplePlanningRow(coupleId, CLOSED, { incomeSaved: true, expensesSaved: true });
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toEqual(NOT_FOUND);
  });

  it("acerto 'sem acerto' ou 'zerado' devolve NOT_FOUND", async () => {
    // Planejado e gasto sem excesso: ninguém passou da parte
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 600_000, month: CLOSED });
    await createIncomeRow(users.userB, { name: "Salário", amountCents: 400_000, month: CLOSED });
    const planning = await createCouplePlanningRow(coupleId, CLOSED, { confirmed: true });
    await createCoupleExpenseRow(planning.id, { name: "Contas", amountCents: 300_000, categoryId });
    await createCoupleActualExpenseRow(coupleId, users.userB, { name: "Pouco", amountCents: 1000, categoryId, spentOn: "2026-10-10" });
    await expect(markCoupleSettlement({ month: CLOSED })).resolves.toEqual(NOT_FOUND);
  });

  it("outro casal não enxerga nem altera a linha", async () => {
    await seedDebt();
    await markCoupleSettlement({ month: CLOSED });
    const userC = await createThirdTestUser();
    mockAuthenticatedUser(userC);
    await expect(undoCoupleSettlement({ month: CLOSED })).resolves.toEqual(NOT_FOUND);
    expect(await prisma.coupleSettlement.count()).toBe(1);
  });
});

describe("dismissMonthClosing", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockSignupMonth("2026-07-01");
    mockAuthenticatedUser(users.userA);
  });

  afterEach(() => vi.useRealTimers());

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(dismissMonthClosing({ month: CLOSED, view: "individual" })).resolves.toEqual(UNAUTHENTICATED);
  });

  it("grava a dispensa, revalida a Home e repetir não falha", async () => {
    await expect(dismissMonthClosing({ month: CLOSED, view: "individual" })).resolves.toMatchObject({ ok: true });
    await expect(dismissMonthClosing({ month: CLOSED, view: "individual" })).resolves.toMatchObject({ ok: true });
    const rows = await prisma.closingDismissal.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: users.userA, view: "individual" });
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith(HOME_ROUTE, "page");
  });

  it.each(["2026-09-01", "2026-11-01", "2026-12-01", "2026-10-15"])(
    "mês %s diferente do mês anterior ao corrente devolve NOT_FOUND",
    async (month) => {
      await expect(dismissMonthClosing({ month, view: "individual" })).resolves.toEqual(NOT_FOUND);
      expect(await prisma.closingDismissal.count()).toBe(0);
    },
  );

  it("aba inválida devolve erro de validação", async () => {
    const result = await dismissMonthClosing({ month: CLOSED, view: "grupo" });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await prisma.closingDismissal.count()).toBe(0);
  });

  it("aba do casal sem casal devolve NOT_FOUND", async () => {
    await expect(dismissMonthClosing({ month: CLOSED, view: "couple" })).resolves.toEqual(NOT_FOUND);
  });

  it("a dispensa de uma pessoa não afeta a outra do casal (FR-025)", async () => {
    await createCoupleWithInvite(users.userA, users.userB);
    await expect(dismissMonthClosing({ month: CLOSED, view: "couple" })).resolves.toMatchObject({ ok: true });
    const rows = await prisma.closingDismissal.findMany();
    expect(rows.map((row) => row.userId)).toEqual([users.userA]);
    const { getClosingDismissals } = await import("@/features/month-closing/queries");
    await expect(getClosingDismissals(users.userB, CLOSED)).resolves.toEqual({ individual: false, couple: false });
    await expect(getClosingDismissals(users.userA, CLOSED)).resolves.toEqual({ individual: false, couple: true });
  });
});
