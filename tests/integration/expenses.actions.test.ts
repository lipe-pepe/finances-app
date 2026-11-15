import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  freezeTestClock,
  createTestUsers,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
  createExpenseRow,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// O mês atual das actions é calculado com o relógio: 13/11/2026 (feature 010)
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createExpense, deleteExpense, updateExpense } from "@/features/expenses/actions";

const MISSING_CATEGORY_ID = "00000000-0000-4000-8000-000000000000";

describe("Server Actions de gastos essenciais", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  it("cria um gasto com categoria", async () => {
    const result = await createExpense({ name: "Aluguel", amount: "1.500,00", categoryId, part: "essentials" });
    expect(result.ok).toBe(true);
    const rows = await prisma.expense.findMany();
    expect(rows).toEqual([
      expect.objectContaining({ userId: users.userA, name: "Aluguel", categoryId }),
    ]);
    expect(rows[0].amount.toString()).toBe("1500");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/control", "page");
    // A Home também é revalidada (feature 009, FR-017)
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]", "page");
  });

  it("interpreta o valor no idioma informado (feature 008)", async () => {
    const input = { name: "Rent", amount: "1,500.25", categoryId, part: "essentials" as const };
    expect((await createExpense({ ...input, locale: "en-US" })).ok).toBe(true);
    const row = await prisma.expense.findFirstOrThrow();
    expect(row.amount.toString()).toBe("1500.25");
    expect(await createExpense({ ...input, locale: "pt-BR" })).toEqual({ ok: false, error: { code: "VALIDATION", fieldErrors: { amount: ["validation.amountInvalid"] } } });
    expect(await updateExpense(row.id, { ...input, amount: "1.500,25", locale: "en-US" })).toEqual(
      { ok: false, error: { code: "VALIDATION", fieldErrors: { amount: ["validation.amountInvalid"] } } },
    );
  });

  it("retorna VALIDATION em categoryId quando a categoria não existe", async () => {
    const result = await createExpense({
      name: "Aluguel",
      amount: "10",
      categoryId: MISSING_CATEGORY_ID,
      part: "essentials",
    });
    expect(result).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { categoryId: ["validation.categoryMissing"] } },
    });
    expect(await prisma.expense.count()).toBe(0);
  });

  it("retorna VALIDATION sem categoria", async () => {
    const result = await createExpense({ name: "Aluguel", amount: "10", categoryId: "", part: "essentials" });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
  });

  it("retorna UNAUTHENTICATED sem sessão", async () => {
    mockAuthenticatedUser(null);
    await expect(createExpense({ name: "Aluguel", amount: "10", categoryId, part: "essentials" })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    await expect(updateExpense(MISSING_CATEGORY_ID, { name: "X", amount: "1", categoryId })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    await expect(deleteExpense(MISSING_CATEGORY_ID)).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("edita todos os campos de um gasto", async () => {
    const other = await getAnyCategory("Alimentação");
    const expense = await prisma.expense.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Aluguel", amount: "1500.00", categoryId },
    });
    const result = await updateExpense(expense.id, {
      name: "Mercado",
      amount: "450,75",
      categoryId: other.id,
    });
    expect(result).toEqual({ ok: true, data: { id: expense.id } });
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } });
    expect(row).toMatchObject({ name: "Mercado", categoryId: other.id });
    expect(row.amount.toString()).toBe("450.75");
  });

  it("apaga um gasto", async () => {
    const expense = await prisma.expense.create({
      data: { month: TEST_MONTH_DATE, userId: users.userA, name: "Aluguel", amount: "1500.00", categoryId },
    });
    await expect(deleteExpense(expense.id)).resolves.toEqual({ ok: true, data: undefined });
    expect(await prisma.expense.count()).toBe(0);
  });

  it("retorna NOT_FOUND ao alterar ou apagar gasto de outro usuário", async () => {
    const expenseOfB = await prisma.expense.create({
      data: { month: TEST_MONTH_DATE, userId: users.userB, name: "Gasto de B", amount: "10.00", categoryId },
    });
    await expect(
      updateExpense(expenseOfB.id, { name: "Invadido", amount: "1", categoryId }),
    ).resolves.toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    await expect(deleteExpense(expenseOfB.id)).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expenseOfB.id } });
    expect(row.name).toBe("Gasto de B");
  });

  it("grava a parte na criação e nunca a muda na edição (features 006 e 007, FR-012)", async () => {
    const created = await createExpense({ name: "Curso", amount: "400", categoryId, part: "free" });
    expect(created.ok).toBe(true);
    const id = created.ok ? created.data.id : "";
    await expect(prisma.expense.findUnique({ where: { id } })).resolves.toMatchObject({ part: "free" });

    // Mesmo que a requisição traga outra parte, ela é descartada
    await expect(
      updateExpense(id, { name: "Curso de inglês", amount: "400", categoryId, part: "essentials" } as never),
    ).resolves.toEqual({ ok: true, data: { id } });
    await expect(prisma.expense.findUnique({ where: { id } })).resolves.toMatchObject({
      name: "Curso de inglês",
      part: "free",
    });

    await updateExpense(id, { name: "Curso", amount: "450", categoryId });
    await expect(prisma.expense.findUnique({ where: { id } })).resolves.toMatchObject({ part: "free" });
  });

  it("recusa a parte education, que saiu na feature 014 (FR-026)", async () => {
    const result = await createExpense({ name: "Curso", amount: "400", categoryId, part: "education" as "free" });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await prisma.expense.count()).toBe(0);
  });

  it("retorna VALIDATION em part para parte inválida (FR-022)", async () => {
    const result = await createExpense({
      name: "Curso",
      amount: "400",
      categoryId,
      part: "outra" as "free",
    });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION", fieldErrors: { part: ["validation.partRequired"] } } });
    expect(await prisma.expense.count()).toBe(0);
  });
});

describe("gastos planejados por mês (feature 010)", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    categoryId = (await getAnyCategory()).id;
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("grava o gasto planejado no mês atual (caso 1)", async () => {
    await createExpense({ name: "Aluguel", amount: "1500", categoryId, part: "essentials" });
    expect((await prisma.expense.findFirstOrThrow()).month).toEqual(TEST_MONTH_DATE);
  });

  it("não altera nem apaga gasto planejado de mês fechado (caso 3, FR-009)", async () => {
    const { id } = await createExpenseRow(users.userA, {
      name: "Aluguel",
      amountCents: 150000,
      categoryId,
      month: TEST_MONTH,
    });
    freezeTestClock("2026-12-02T15:00:00Z");
    await expect(updateExpense(id, { name: "Outro", amount: "1", categoryId })).resolves.toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    await expect(deleteExpense(id)).resolves.toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await prisma.expense.findUniqueOrThrow({ where: { id } })).toMatchObject({
      name: "Aluguel",
    });
  });
});
