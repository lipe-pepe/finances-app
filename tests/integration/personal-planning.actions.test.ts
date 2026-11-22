import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createCoupleWithInvite,
  createIncomeRow,
  createPersonalPlanningRow,
  createTestUsers,
  freezeTestClock,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { confirmPersonalPlanning } from "@/features/personal-planning/actions";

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
