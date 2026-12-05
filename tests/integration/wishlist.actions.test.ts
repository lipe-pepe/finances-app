import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createExpenseRow,
  createTestUsers,
  createWishRow,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// Server Actions da lista de desejos (feature 021). O relógio fica em 13/11/2026 (mês atual).
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createWish, deleteWish, updateWish } from "@/features/wishlist/actions";

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

describe("desejos individuais: criar, editar e excluir (T011)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  it("sem sessão, as três actions devolvem UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    const unauthenticated = { ok: false, error: { code: "UNAUTHENTICATED" } };
    expect(await createWish({ scope: "individual", name: "Camisa", amount: "120,00" })).toEqual(
      unauthenticated,
    );
    expect(
      await updateWish({ scope: "individual", id: MISSING_ID, name: "Camisa", amount: "120,00" }),
    ).toEqual(unauthenticated);
    expect(await deleteWish({ scope: "individual", id: MISSING_ID })).toEqual(unauthenticated);
  });

  it("cria com o usuário autenticado, o valor em Decimal e o link normalizado", async () => {
    const result = await createWish({
      scope: "individual",
      name: "Camisa",
      amount: "120,50",
      url: "loja.exemplo/camisa",
    });
    expect(result.ok).toBe(true);
    const row = await prisma.wish.findFirstOrThrow();
    expect(row).toMatchObject({
      userId: users.userA,
      name: "Camisa",
      url: "https://loja.exemplo/camisa",
    });
    expect(row.amount.toString()).toBe("120.5");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/wishlist", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning/couple", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/personal-planning", "layout");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/couple-planning", "layout");
  });

  it("interpreta o valor no idioma informado", async () => {
    const result = await createWish({ scope: "individual", name: "Shirt", amount: "1,200.00", locale: "en-US" });
    expect(result.ok).toBe(true);
    expect((await prisma.wish.findFirstOrThrow()).amount.toString()).toBe("1200");
  });

  it("recusa link javascript: com VALIDATION e não grava", async () => {
    const result = await createWish({
      scope: "individual",
      name: "Camisa",
      amount: "120,00",
      url: "javascript:alert(1)",
    });
    expect(result).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { url: ["wishlist.errors.urlInvalid"] } },
    });
    expect(await prisma.wish.count()).toBe(0);
  });

  it("edita nome, valor e link; o link vazio vira nulo", async () => {
    const wish = await createWishRow(users.userA, { name: "Camisa", amountCents: 12000, url: "https://a.com" });
    const result = await updateWish({ scope: "individual", id: wish.id, name: "Tênis", amount: "450,00", url: "" });
    expect(result).toEqual({ ok: true, data: { id: wish.id } });
    const row = await prisma.wish.findUniqueOrThrow({ where: { id: wish.id } });
    expect(row).toMatchObject({ name: "Tênis", url: null });
    expect(row.amount.toString()).toBe("450");
  });

  it("editar ou excluir o desejo de outro usuário devolve NOT_FOUND sem mudar nada", async () => {
    const wish = await createWishRow(users.userB, { name: "Camisa", amountCents: 12000 });
    expect(
      await updateWish({ scope: "individual", id: wish.id, name: "Mudou", amount: "1,00" }),
    ).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await deleteWish({ scope: "individual", id: wish.id })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const row = await prisma.wish.findUniqueOrThrow({ where: { id: wish.id } });
    expect(row.name).toBe("Camisa");
  });

  it("excluir um desejo deixa os gastos de origem com wish_id nulo", async () => {
    const { id: categoryId } = await getAnyCategory("Outros");
    const wish = await createWishRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const expense = await createExpenseRow(users.userA, {
      name: "Camisa",
      amountCents: 12000,
      categoryId,
      part: "free",
      wishId: wish.id,
    });
    expect(await deleteWish({ scope: "individual", id: wish.id })).toEqual({ ok: true, data: undefined });
    expect(await prisma.wish.count()).toBe(0);
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } });
    expect(row.wishId).toBeNull();
  });
});
