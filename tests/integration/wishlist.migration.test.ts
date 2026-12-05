import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createCouplePlanningRow,
  createCoupleRows,
  createCoupleWishRow,
  createExpenseRow,
  createTestUsers,
  createWishRow,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// Estrutura da migração 20261205000000_wishlist (feature 021, T014): tabelas, CHECKs, índices
// únicos parciais e o SET NULL da origem. O banco de teste já está migrado.

describe("migração da lista de desejos", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    ({ id: categoryId } = await getAnyCategory("Outros"));
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("as tabelas novas existem com RLS ligado", async () => {
    const rows = await prisma.$queryRaw<{ relname: string; relrowsecurity: boolean }[]>`
      SELECT relname, relrowsecurity FROM pg_class
      WHERE relname IN ('wishes', 'couple_wishes') ORDER BY relname`;
    expect(rows).toEqual([
      { relname: "couple_wishes", relrowsecurity: true },
      { relname: "wishes", relrowsecurity: true },
    ]);
  });

  it("as colunas de origem existem nos gastos", async () => {
    const rows = await prisma.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE (table_name = 'expenses' AND column_name = 'wish_id')
         OR (table_name = 'couple_expenses' AND column_name = 'couple_wish_id')
      ORDER BY table_name`;
    expect(rows).toEqual([
      { table_name: "couple_expenses", column_name: "couple_wish_id" },
      { table_name: "expenses", column_name: "wish_id" },
    ]);
  });

  it("os desejos têm categoria obrigatória (feature 022, migração 20261206000000_wish_categories)", async () => {
    const rows = await prisma.$queryRaw<{ table_name: string; is_nullable: string }[]>`
      SELECT table_name, is_nullable FROM information_schema.columns
      WHERE table_name IN ('wishes', 'couple_wishes') AND column_name = 'category_id'
      ORDER BY table_name`;
    expect(rows).toEqual([
      { table_name: "couple_wishes", is_nullable: "NO" },
      { table_name: "wishes", is_nullable: "NO" },
    ]);
  });

  it("a FK da categoria recusa id inexistente e impede apagar categoria em uso (RESTRICT)", async () => {
    await expect(
      createWishRow(users.userA, {
        name: "Sem categoria",
        amountCents: 100,
        categoryId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toThrow();
    const temp = await prisma.category.create({ data: { name: "Categoria temporária 022" } });
    try {
      await createWishRow(users.userA, { name: "Camisa", amountCents: 100, categoryId: temp.id });
      await expect(prisma.category.delete({ where: { id: temp.id } })).rejects.toThrow();
    } finally {
      await prisma.wish.deleteMany({ where: { categoryId: temp.id } });
      await prisma.category.delete({ where: { id: temp.id } });
    }
  });

  it('a categoria "Vestuário" existe (feature 022, FR-029)', async () => {
    expect(await prisma.category.findUnique({ where: { name: "Vestuário" } })).not.toBeNull();
  });

  it("os CHECKs recusam valor fora do limite e link sem http(s)", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    await expect(createWishRow(users.userA, { name: "Zero", amountCents: 0 })).rejects.toThrow();
    await expect(
      createWishRow(users.userA, { name: "Alto", amountCents: 100_000_000_000 }),
    ).rejects.toThrow();
    await expect(
      createWishRow(users.userA, { name: "Script", amountCents: 100, url: "javascript:alert(1)" }),
    ).rejects.toThrow();
    await expect(createCoupleWishRow(coupleId, { name: "Zero", amountCents: 0 })).rejects.toThrow();
    await expect(
      createCoupleWishRow(coupleId, { name: "Ftp", amountCents: 100, url: "ftp://a.com" }),
    ).rejects.toThrow();
    // Válidos passam
    await createWishRow(users.userA, { name: "Ok", amountCents: 100, url: "HTTPS://a.com" });
    await createCoupleWishRow(coupleId, { name: "Ok", amountCents: 100, url: "http://a.com" });
  });

  it("só gastos livres têm desejo de origem", async () => {
    const wish = await createWishRow(users.userA, { name: "Camisa", amountCents: 12000 });
    await expect(
      createExpenseRow(users.userA, {
        name: "Camisa",
        amountCents: 12000,
        categoryId,
        part: "essentials",
        wishId: wish.id,
      }),
    ).rejects.toThrow();

    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const coupleWish = await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const planning = await createCouplePlanningRow(coupleId, undefined, { confirmed: true });
    await expect(
      prisma.coupleExpense.create({
        data: {
          couplePlanningId: planning.id,
          group: "essentials",
          name: "Sofá",
          amount: "1000.00",
          categoryId,
          position: 0,
          coupleWishId: coupleWish.id,
        },
      }),
    ).rejects.toThrow();
  });

  it("o mesmo desejo entra uma vez por mês e pode entrar em outro mês", async () => {
    const wish = await createWishRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const row = { name: "Camisa", amountCents: 12000, categoryId, part: "free" as const, wishId: wish.id };
    await createExpenseRow(users.userA, row);
    await expect(createExpenseRow(users.userA, row)).rejects.toThrow();
    await createExpenseRow(users.userA, { ...row, month: "2026-12-01" });
    // Gastos sem origem não são afetados pelo índice
    await createExpenseRow(users.userA, { name: "Livre", amountCents: 100, categoryId, part: "free" });
    await createExpenseRow(users.userA, { name: "Livre", amountCents: 100, categoryId, part: "free" });
  });

  it("o mesmo desejo do casal entra uma vez por planejamento", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const wish = await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const november = await createCouplePlanningRow(coupleId, "2026-11-01", { confirmed: true });
    const december = await createCouplePlanningRow(coupleId, "2026-12-01", { confirmed: true });
    const data = { group: "free" as const, name: "Sofá", amount: "1000.00", categoryId, coupleWishId: wish.id };
    await prisma.coupleExpense.create({ data: { ...data, couplePlanningId: november.id, position: 0 } });
    await expect(
      prisma.coupleExpense.create({ data: { ...data, couplePlanningId: november.id, position: 1 } }),
    ).rejects.toThrow();
    await prisma.coupleExpense.create({ data: { ...data, couplePlanningId: december.id, position: 0 } });
  });

  it("excluir o desejo deixa o gasto com a origem nula", async () => {
    const wish = await createWishRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const expense = await createExpenseRow(users.userA, {
      name: "Camisa",
      amountCents: 12000,
      categoryId,
      part: "free",
      wishId: wish.id,
    });
    await prisma.wish.delete({ where: { id: wish.id } });
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } });
    expect(row.wishId).toBeNull();

    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const coupleWish = await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const planning = await createCouplePlanningRow(coupleId, undefined, { confirmed: true });
    const coupleExpense = await prisma.coupleExpense.create({
      data: {
        couplePlanningId: planning.id,
        group: "free",
        name: "Sofá",
        amount: "1000.00",
        categoryId,
        position: 0,
        coupleWishId: coupleWish.id,
      },
    });
    await prisma.coupleWish.delete({ where: { id: coupleWish.id } });
    const coupleRow = await prisma.coupleExpense.findUniqueOrThrow({ where: { id: coupleExpense.id } });
    expect(coupleRow.coupleWishId).toBeNull();
  });
});
