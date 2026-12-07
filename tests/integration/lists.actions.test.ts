import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  TEST_MONTH_DATE,
  createCouplePlanningRow,
  createCoupleExpenseRow,
  createCoupleListItemRow,
  createCoupleWithInvite,
  createExpenseRow,
  createInviteRow,
  createTestUsers,
  createThirdTestUser,
  createListItemRow,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { RedirectError, mockAuthenticatedUser } from "../setup/mocks";

// Server Actions da lista de desejos (feature 021). O relógio fica em 13/11/2026 (mês atual).
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { acceptInvite } from "@/features/couple/actions";
import { dissolveCouple } from "@/features/couple-settings/actions";
import { addListItemToPlanning, createListItem, deleteListItem, updateListItem } from "@/features/lists/actions";

const MISSING_ID = "00000000-0000-4000-8000-000000000000";

// Categoria dos desejos criados pelas actions (feature 022, FR-022); "Moradia" existe no seed
let wishCategoryId = MISSING_ID;
beforeAll(async () => {
  ({ id: wishCategoryId } = await getAnyCategory("Moradia"));
});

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
    expect(await createListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, name: "Camisa", amount: "120,00" })).toEqual(
      unauthenticated,
    );
    expect(
      await updateListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, id: MISSING_ID, name: "Camisa", amount: "120,00" }),
    ).toEqual(unauthenticated);
    expect(await deleteListItem({ scope: "individual", id: MISSING_ID })).toEqual(unauthenticated);
  });

  it("cria com o usuário autenticado, o valor em Decimal e o link normalizado", async () => {
    const result = await createListItem({
      kind: "wish",
      scope: "individual",
      categoryId: wishCategoryId,
      name: "Camisa",
      amount: "120,50",
      url: "loja.exemplo/camisa",
    });
    expect(result.ok).toBe(true);
    const row = await prisma.listItem.findFirstOrThrow();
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

  it("grava a categoria; sem categoria ou com categoria inexistente não grava (feature 022, FR-022)", async () => {
    expect((await createListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, name: "Camisa", amount: "1,00" })).ok).toBe(true);
    expect((await prisma.listItem.findFirstOrThrow()).categoryId).toBe(wishCategoryId);
    expect(await createListItem({ kind: "wish" as const, scope: "individual", categoryId: "", name: "Camisa", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { categoryId: ["validation.categoryRequired"] } },
    });
    expect(await createListItem({ kind: "wish" as const, scope: "individual", categoryId: MISSING_ID, name: "Camisa", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { categoryId: ["validation.categoryMissing"] } },
    });
    expect(await prisma.listItem.count()).toBe(1);
  });

  it("editar troca a categoria (feature 022, FR-022)", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const { id: clothing } = await getAnyCategory("Vestuário");
    const result = await updateListItem({ kind: "wish" as const, scope: "individual", categoryId: clothing, id: wish.id, name: "Camisa", amount: "120,00" });
    expect(result.ok).toBe(true);
    expect((await prisma.listItem.findUniqueOrThrow({ where: { id: wish.id } })).categoryId).toBe(clothing);
  });

  it("interpreta o valor no idioma informado", async () => {
    const result = await createListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, name: "Shirt", amount: "1,200.00", locale: "en-US" });
    expect(result.ok).toBe(true);
    expect((await prisma.listItem.findFirstOrThrow()).amount.toString()).toBe("1200");
  });

  it("recusa link javascript: com VALIDATION e não grava", async () => {
    const result = await createListItem({
      kind: "wish",
      scope: "individual",
      categoryId: wishCategoryId,
      name: "Camisa",
      amount: "120,00",
      url: "javascript:alert(1)",
    });
    expect(result).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { url: ["lists.errors.urlInvalid"] } },
    });
    expect(await prisma.listItem.count()).toBe(0);
  });

  it("edita nome, valor e link; o link vazio vira nulo", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000, url: "https://a.com" });
    const result = await updateListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, id: wish.id, name: "Tênis", amount: "450,00", url: "" });
    expect(result).toEqual({ ok: true, data: { id: wish.id } });
    const row = await prisma.listItem.findUniqueOrThrow({ where: { id: wish.id } });
    expect(row).toMatchObject({ name: "Tênis", url: null });
    expect(row.amount.toString()).toBe("450");
  });

  it("editar ou excluir o desejo de outro usuário devolve NOT_FOUND sem mudar nada", async () => {
    const wish = await createListItemRow(users.userB, { name: "Camisa", amountCents: 12000 });
    expect(
      await updateListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, id: wish.id, name: "Mudou", amount: "1,00" }),
    ).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
    expect(await deleteListItem({ scope: "individual", id: wish.id })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    const row = await prisma.listItem.findUniqueOrThrow({ where: { id: wish.id } });
    expect(row.name).toBe("Camisa");
  });

  it("excluir um desejo deixa os gastos de origem com wish_id nulo", async () => {
    const { id: categoryId } = await getAnyCategory("Outros");
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const expense = await createExpenseRow(users.userA, {
      name: "Camisa",
      amountCents: 12000,
      categoryId,
      part: "free",
      listItemId: wish.id,
    });
    expect(await deleteListItem({ scope: "individual", id: wish.id })).toEqual({ ok: true, data: undefined });
    expect(await prisma.listItem.count()).toBe(0);
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } });
    expect(row.listItemId).toBeNull();
  });
});

describe("desejos do casal: criar, editar e excluir (T042)", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    mockAuthenticatedUser(users.userA);
  });

  it("grava o couple_id do casal do usuário e quem cadastrou", async () => {
    const result = await createListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, name: "Sofá", amount: "1.000,00" });
    expect(result.ok).toBe(true);
    const row = await prisma.coupleListItem.findFirstOrThrow();
    expect(row).toMatchObject({ coupleId, createdBy: users.userA, name: "Sofá", url: null });
    expect(await prisma.listItem.count()).toBe(0);
  });

  it("o parceiro edita e exclui; um terceiro recebe NOT_FOUND", async () => {
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000, createdBy: users.userA });

    mockAuthenticatedUser(userC);
    // C não tem casal: o escopo do casal não vale para ele
    expect(await updateListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, id: wish.id, name: "X", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { scope: ["couple.errors.notPaired"] } },
    });
    expect(await updateListItem({ kind: "wish" as const, scope: "individual", categoryId: wishCategoryId, id: wish.id, name: "X", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });

    mockAuthenticatedUser(users.userB);
    expect(await updateListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, id: wish.id, name: "Sofá cinza", amount: "900,00" })).toEqual({
      ok: true,
      data: { id: wish.id },
    });
    expect((await prisma.coupleListItem.findUniqueOrThrow({ where: { id: wish.id } })).name).toBe("Sofá cinza");
    expect((await deleteListItem({ scope: "couple", id: wish.id })).ok).toBe(true);
    expect(await prisma.coupleListItem.count()).toBe(0);
  });

  it("desejo de outro casal devolve NOT_FOUND", async () => {
    // Outro casal qualquer (sem membros de teste disponíveis, um casal vazio basta)
    const foreign = await prisma.couple.create({ data: {}, select: { id: true } });
    const wish = await createCoupleListItemRow(foreign.id, { name: "Alheio", amountCents: 100 });
    expect(await updateListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, id: wish.id, name: "X", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(await deleteListItem({ scope: "couple", id: wish.id })).toEqual({ ok: false, error: { code: "NOT_FOUND" } });
  });

  it("sem casal, devolve o erro de campo couple.errors.notPaired", async () => {
    mockAuthenticatedUser(userC);
    expect(await createListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, name: "Sofá", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { scope: ["couple.errors.notPaired"] } },
    });
    expect(await prisma.coupleListItem.count()).toBe(0);
  });

  it("depois de desfeito, o desejo não é editável; depois do aceite que reativa, volta a ser", async () => {
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000 });
    expect((await dissolveCouple()).ok).toBe(true);
    expect(await updateListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, id: wish.id, name: "X", amount: "1,00" })).toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { scope: ["couple.errors.notPaired"] } },
    });
    // A linha continua no banco (feature 020: desfazer guarda os dados)
    expect(await prisma.coupleListItem.count()).toBe(1);

    // B convida de novo e A aceita: o mesmo casal volta
    await createInviteRow(users.userB, "w".repeat(43));
    await expect(acceptInvite({ token: "w".repeat(43) })).rejects.toBeInstanceOf(RedirectError);
    expect(await updateListItem({ kind: "wish" as const, scope: "couple", categoryId: wishCategoryId, id: wish.id, name: "Sofá de novo", amount: "1,00" })).toEqual({
      ok: true,
      data: { id: wish.id },
    });
  });
});

describe("addListItemToPlanning individual (T027)", () => {
  let users: TestUsers;
  let clothingCategoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    ({ id: clothingCategoryId } = await getAnyCategory("Vestuário"));
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    expect(await addListItemToPlanning({ scope: "individual", listItemId: MISSING_ID, month: TEST_MONTH })).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("cria o gasto livre do mês com nome, valor, origem e a categoria do desejo; o desejo continua na lista (feature 022, FR-024)", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12050, categoryId: clothingCategoryId });
    const result = await addListItemToPlanning({ scope: "individual", listItemId: wish.id, month: TEST_MONTH });
    expect(result.ok).toBe(true);
    const expense = await prisma.expense.findFirstOrThrow();
    expect(expense).toMatchObject({
      userId: users.userA,
      month: TEST_MONTH_DATE,
      part: "free",
      name: "Camisa",
      categoryId: clothingCategoryId,
      listItemId: wish.id,
    });
    expect(expense.amount.toString()).toBe("120.5");
    expect(await prisma.listItem.count()).toBe(1);
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/wishlist", "page");
  });

  it("a segunda vez no mesmo mês devolve LIST_ITEM_ALREADY_PLANNED", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    await addListItemToPlanning({ scope: "individual", listItemId: wish.id, month: TEST_MONTH });
    expect(await addListItemToPlanning({ scope: "individual", listItemId: wish.id, month: TEST_MONTH })).toEqual({
      ok: false,
      error: { code: "LIST_ITEM_ALREADY_PLANNED" },
    });
    expect(await prisma.expense.count()).toBe(1);
  });

  it("desejo de outro usuário devolve NOT_FOUND", async () => {
    const wish = await createListItemRow(users.userB, { name: "Camisa", amountCents: 12000 });
    expect(await addListItemToPlanning({ scope: "individual", listItemId: wish.id, month: TEST_MONTH })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("mês diferente do atual devolve MONTH_CHANGED", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    expect(await addListItemToPlanning({ scope: "individual", listItemId: wish.id, month: "2026-10-01" })).toEqual({
      ok: false,
      error: { code: "MONTH_CHANGED" },
    });
  });
});

describe("addListItemToPlanning do casal (T047)", () => {
  let users: TestUsers;
  let coupleId: string;
  let otherCategoryId: string;
  let clothingCategoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    await createThirdTestUser();
    ({ id: otherCategoryId } = await getAnyCategory("Outros"));
    ({ id: clothingCategoryId } = await getAnyCategory("Vestuário"));
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    mockAuthenticatedUser(users.userA);
  });

  it("cria o gasto livre do casal no fim do grupo, com a categoria do desejo e a origem (feature 022, FR-024)", async () => {
    const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    await createCoupleExpenseRow(planning.id, {
      name: "Cinema",
      amountCents: 5000,
      categoryId: otherCategoryId,
      group: "free",
      position: 3,
    });
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000, categoryId: clothingCategoryId });
    const result = await addListItemToPlanning({ scope: "couple", listItemId: wish.id, month: TEST_MONTH });
    expect(result.ok).toBe(true);
    const created = await prisma.coupleExpense.findFirstOrThrow({ where: { coupleListItemId: wish.id } });
    expect(created).toMatchObject({
      couplePlanningId: planning.id,
      group: "free",
      name: "Sofá",
      categoryId: clothingCategoryId,
      position: 4,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/planning/couple", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/[lang]/wishlist", "page");
  });

  it("planejamento não confirmado devolve o mesmo erro de createCouplePlannedItem", async () => {
    await createCouplePlanningRow(coupleId, TEST_MONTH, { expensesSaved: true });
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000 });
    expect(await addListItemToPlanning({ scope: "couple", listItemId: wish.id, month: TEST_MONTH })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("na corrida entre A e B, só um gasto é criado e o outro recebe LIST_ITEM_ALREADY_PLANNED", async () => {
    await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const input = { scope: "couple" as const, listItemId: wish.id, month: TEST_MONTH };
    // A e B ao mesmo tempo: o mock de sessão é por chamada, então cada uma resolve o próprio usuário
    mockAuthenticatedUser(users.userA);
    const first = addListItemToPlanning(input);
    mockAuthenticatedUser(users.userB);
    const second = addListItemToPlanning(input);
    const results = await Promise.all([first, second]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok)).toEqual([
      { ok: false, error: { code: "LIST_ITEM_ALREADY_PLANNED" } },
    ]);
    expect(await prisma.coupleExpense.count({ where: { coupleListItemId: wish.id } })).toBe(1);
  });

  it("desejo de outro casal devolve NOT_FOUND", async () => {
    await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    const foreign = await prisma.couple.create({ data: {}, select: { id: true } });
    const wish = await createCoupleListItemRow(foreign.id, { name: "Alheio", amountCents: 100 });
    expect(await addListItemToPlanning({ scope: "couple", listItemId: wish.id, month: TEST_MONTH })).toEqual({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });
});
