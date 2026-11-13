import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH_DATE,
  freezeTestClock,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
  createGoalRow,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// O mês atual das actions é calculado com o relógio: 13/11/2026 (feature 010)
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createGoal, deleteGoal, updateGoal } from "@/features/goals/actions";

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

describe("Server Actions de metas futuras", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory("Viagem")).id;
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  it("cria uma meta sem categoria", async () => {
    const result = await createGoal({ name: "Viagem", amount: "500" });
    expect(result.ok).toBe(true);
    const rows = await prisma.goal.findMany();
    expect(rows).toEqual([
      expect.objectContaining({ userId: users.userA, name: "Viagem", categoryId: null }),
    ]);
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning", "page");
    // A Home também é revalidada (feature 009, FR-017)
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]", "page");
  });

  it("interpreta o valor no idioma informado (feature 008)", async () => {
    expect((await createGoal({ name: "Trip", amount: "2,000.50", locale: "en-US" })).ok).toBe(true);
    const row = await prisma.goal.findFirstOrThrow();
    expect(row.amount.toString()).toBe("2000.5");
    expect(await createGoal({ name: "Viagem", amount: "2,000.50", locale: "pt-BR" })).toEqual(
      { ok: false, error: { code: "VALIDATION", fieldErrors: { amount: ["validation.amountInvalid"] } } },
    );
  });

  it("cria uma meta com categoria", async () => {
    await createGoal({ name: "Viagem", amount: "500", categoryId });
    const row = await prisma.goal.findFirstOrThrow();
    expect(row.categoryId).toBe(categoryId);
  });

  it("retorna VALIDATION quando a categoria informada não existe", async () => {
    const result = await createGoal({ name: "Viagem", amount: "500", categoryId: MISSING_ID });
    expect(result).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { categoryId: ["validation.categoryMissing"] } },
    });
    expect(await prisma.goal.count()).toBe(0);
  });

  it("edita uma meta removendo a categoria", async () => {
    const goal = await prisma.goal.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Viagem", amount: "500.00", categoryId },
    });
    const result = await updateGoal(goal.id, { name: "Viagem longa", amount: "800", categoryId: null });
    expect(result).toEqual({ ok: true, data: { id: goal.id } });
    const row = await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect(row).toMatchObject({ name: "Viagem longa", categoryId: null });
    expect(row.amount.toString()).toBe("800");
  });

  it("apaga uma meta", async () => {
    const goal = await prisma.goal.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Viagem", amount: "500.00" },
    });
    await expect(deleteGoal(goal.id)).resolves.toEqual({ ok: true, data: undefined });
    expect(await prisma.goal.count()).toBe(0);
  });

  it("retorna UNAUTHENTICATED sem sessão", async () => {
    mockAuthenticatedUser(null);
    for (const result of [
      await createGoal({ name: "Viagem", amount: "500" }),
      await updateGoal(MISSING_ID, { name: "Viagem", amount: "500" }),
      await deleteGoal(MISSING_ID),
    ]) {
      expect(result).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    }
  });

  it("retorna NOT_FOUND ao alterar ou apagar meta de outro usuário", async () => {
    const goalOfB = await prisma.goal.create({
      data: { month: TEST_MONTH_DATE, userId: users.userB, name: "Meta de B", amount: "1.00" },
    });
    await expect(updateGoal(goalOfB.id, { name: "Invadida", amount: "1" })).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    await expect(deleteGoal(goalOfB.id)).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect((await prisma.goal.findUniqueOrThrow({ where: { id: goalOfB.id } })).name).toBe(
      "Meta de B",
    );
  });
});

describe("metas por mês (feature 010)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("grava a meta no mês atual (caso 1)", async () => {
    await createGoal({ name: "Viagem", amount: "500" });
    expect((await prisma.goal.findFirstOrThrow()).month).toEqual(TEST_MONTH_DATE);
  });

  it("não altera nem apaga meta de mês fechado (caso 3, FR-009)", async () => {
    const { id } = await createGoalRow(users.userA, { name: "Viagem", amountCents: 50000 });
    freezeTestClock("2026-12-02T15:00:00Z");
    await expect(updateGoal(id, { name: "Outra", amount: "1" })).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    await expect(deleteGoal(id)).resolves.toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await prisma.goal.findUniqueOrThrow({ where: { id } })).toMatchObject({ name: "Viagem" });
  });
});
