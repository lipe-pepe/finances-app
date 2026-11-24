import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  freezeTestClock,
  createTestUsers,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// O mês atual das actions é calculado com o relógio: 13/11/2026 (feature 010)
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createIncome, deleteIncome, updateIncome } from "@/features/incomes/actions";

describe("Server Actions de ganhos", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  describe("createIncome", () => {
    it("interpreta o valor no formato do idioma informado (feature 008)", async () => {
      const result = await createIncome({ name: "Bonus", amount: "1,234.56", locale: "en-US" });
      expect(result.ok).toBe(true);
      const rows = await prisma.income.findMany();
      expect(rows[0].amount.toString()).toBe("1234.56");
    });

    it("rejeita o formato americano em pt-BR, sem idioma e com idioma inválido", async () => {
      for (const locale of ["pt-BR", undefined, "xx"]) {
        const result = await createIncome({ name: "Bônus", amount: "1,234.56", locale });
        expect(result).toEqual({
          ok: false,
          error: { code: "VALIDATION", fieldErrors: { amount: ["validation.amountInvalid"] } },
        });
      }
      expect(await prisma.income.count()).toBe(0);
    });

    it("persiste o ganho do usuário logado", async () => {
      const result = await createIncome({ name: "Freelance", amount: "1.250,50" });
      expect(result.ok).toBe(true);
      const rows = await prisma.income.findMany();
      expect(rows).toHaveLength(1);
      expect(rows[0].userId).toBe(users.userA);
      expect(rows[0].amount.toString()).toBe("1250.5");
      expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning", "page");
      // A Home também é revalidada (feature 009, FR-017)
      expect(revalidatePath).toHaveBeenCalledWith("/[lang]", "page");
    });

    it("retorna VALIDATION e não persiste com entrada inválida", async () => {
      const result = await createIncome({ name: "", amount: "0" });
      expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
      if (!result.ok && result.error.code === "VALIDATION") {
        expect(Object.keys(result.error.fieldErrors).sort()).toEqual(["amount", "name"]);
      }
      expect(await prisma.income.count()).toBe(0);
    });

    it("retorna UNAUTHENTICATED sem sessão", async () => {
      mockAuthenticatedUser(null);
      const result = await createIncome({ name: "Salário", amount: "100" });
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
      expect(await prisma.income.count()).toBe(0);
    });
  });

  describe("updateIncome", () => {
    it("altera nome e valor", async () => {
      const income = await prisma.income.create({
        data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "5000.00" },
      });
      const result = await updateIncome(income.id, { name: "Salário novo", amount: "5500" });
      expect(result).toEqual({ ok: true, data: { id: income.id } });
      const row = await prisma.income.findUniqueOrThrow({ where: { id: income.id } });
      expect(row.name).toBe("Salário novo");
      expect(row.amount.toString()).toBe("5500");
    });

    it("retorna NOT_FOUND ao tentar alterar o ganho de outro usuário", async () => {
      const incomeOfB = await prisma.income.create({
        data: { month: TEST_MONTH_DATE, userId: users.userB, name: "Salário de B", amount: "100.00" },
      });
      const result = await updateIncome(incomeOfB.id, { name: "Invadido", amount: "1" });
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
      const row = await prisma.income.findUniqueOrThrow({ where: { id: incomeOfB.id } });
      expect(row.name).toBe("Salário de B");
    });

    it("retorna NOT_FOUND para id inválido", async () => {
      const result = await updateIncome("nao-e-uuid", { name: "X", amount: "1" });
      expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    });

    it("retorna VALIDATION com entrada inválida", async () => {
      const income = await prisma.income.create({
        data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "5000.00" },
      });
      const result = await updateIncome(income.id, { name: "Salário", amount: "abc" });
      expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    });

    it("retorna UNAUTHENTICATED sem sessão", async () => {
      mockAuthenticatedUser(null);
      const result = await updateIncome("00000000-0000-0000-0000-000000000000", {
        name: "X",
        amount: "1",
      });
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    });
  });

  describe("deleteIncome", () => {
    it("apaga o ganho do usuário", async () => {
      const income = await prisma.income.create({
        data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "5000.00" },
      });
      await expect(deleteIncome(income.id)).resolves.toEqual({ ok: true, data: undefined });
      expect(await prisma.income.count()).toBe(0);
    });

    it("retorna NOT_FOUND ao tentar apagar o ganho de outro usuário", async () => {
      const incomeOfB = await prisma.income.create({
        data: { month: TEST_MONTH_DATE, userId: users.userB, name: "Salário de B", amount: "100.00" },
      });
      await expect(deleteIncome(incomeOfB.id)).resolves.toEqual({
        ok: false,
        error: { code: "NOT_FOUND" },
      });
      expect(await prisma.income.count()).toBe(1);
    });

    it("retorna UNAUTHENTICATED sem sessão", async () => {
      mockAuthenticatedUser(null);
      await expect(deleteIncome("00000000-0000-0000-0000-000000000000")).resolves.toEqual({
        ok: false,
        error: { code: "UNAUTHENTICATED" },
      });
    });
  });
});

describe("ganhos por mês (feature 010)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("grava o ganho no mês atual (caso 1)", async () => {
    await createIncome({ name: "Salário", amount: "5000" });
    const row = await prisma.income.findFirstOrThrow();
    expect(row.month).toEqual(TEST_MONTH_DATE);
    expect(TEST_MONTH).toBe("2026-11-01");
  });

  it("não altera nem apaga ganho de mês fechado (caso 3, FR-009)", async () => {
    const income = await prisma.income.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Salário", amount: "5000.00" },
    });
    freezeTestClock("2026-12-02T15:00:00Z");
    await expect(updateIncome(income.id, { name: "Novo", amount: "1" })).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    await expect(deleteIncome(income.id)).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const row = await prisma.income.findUniqueOrThrow({ where: { id: income.id } });
    expect(row).toMatchObject({ name: "Salário", month: TEST_MONTH_DATE });
  });

  it("na virada do mês, o ganho novo vai para dezembro (FR-003)", async () => {
    freezeTestClock("2026-12-02T15:00:00Z");
    await createIncome({ name: "Salário de dezembro", amount: "100" });
    const row = await prisma.income.findFirstOrThrow();
    expect(row.month).toEqual(new Date("2026-12-01T00:00:00.000Z"));
  });
});
