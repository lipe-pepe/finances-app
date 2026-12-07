import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createCouplePlanningRow,
  createCoupleRows,
  createCoupleListItemRow,
  createExpenseRow,
  createGoalRow,
  createTestUsers,
  createListItemRow,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// Estrutura das migrações das listas (features 021 a 023): tabelas, CHECKs, índices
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
      WHERE relname IN ('list_items', 'couple_list_items') ORDER BY relname`;
    expect(rows).toEqual([
      { relname: "couple_list_items", relrowsecurity: true },
      { relname: "list_items", relrowsecurity: true },
    ]);
  });

  it("as colunas de origem existem nos gastos", async () => {
    const rows = await prisma.$queryRaw<{ table_name: string; column_name: string }[]>`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE (table_name = 'expenses' AND column_name = 'list_item_id')
         OR (table_name = 'couple_expenses' AND column_name = 'couple_list_item_id')
      ORDER BY table_name`;
    expect(rows).toEqual([
      { table_name: "couple_expenses", column_name: "couple_list_item_id" },
      { table_name: "expenses", column_name: "list_item_id" },
    ]);
  });

  it("a categoria é anulável na coluna; o CHECK a exige fora das metas (migração 20261207000000_lists)", async () => {
    const rows = await prisma.$queryRaw<{ table_name: string; is_nullable: string }[]>`
      SELECT table_name, is_nullable FROM information_schema.columns
      WHERE table_name IN ('list_items', 'couple_list_items') AND column_name = 'category_id'
      ORDER BY table_name`;
    expect(rows).toEqual([
      { table_name: "couple_list_items", is_nullable: "YES" },
      { table_name: "list_items", is_nullable: "YES" },
    ]);
  });

  it("a FK da categoria recusa id inexistente e impede apagar categoria em uso (RESTRICT)", async () => {
    await expect(
      createListItemRow(users.userA, {
        name: "Sem categoria",
        amountCents: 100,
        categoryId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toThrow();
    const temp = await prisma.category.create({ data: { name: "Categoria temporária 022" } });
    try {
      await createListItemRow(users.userA, { name: "Camisa", amountCents: 100, categoryId: temp.id });
      await expect(prisma.category.delete({ where: { id: temp.id } })).rejects.toThrow();
    } finally {
      await prisma.listItem.deleteMany({ where: { categoryId: temp.id } });
      await prisma.category.delete({ where: { id: temp.id } });
    }
  });

  it('a categoria "Vestuário" existe (feature 022, FR-029)', async () => {
    expect(await prisma.category.findUnique({ where: { name: "Vestuário" } })).not.toBeNull();
  });

  it("os CHECKs recusam valor fora do limite e link sem http(s)", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    await expect(createListItemRow(users.userA, { name: "Zero", amountCents: 0 })).rejects.toThrow();
    await expect(
      createListItemRow(users.userA, { name: "Alto", amountCents: 100_000_000_000 }),
    ).rejects.toThrow();
    await expect(
      createListItemRow(users.userA, { name: "Script", amountCents: 100, url: "javascript:alert(1)" }),
    ).rejects.toThrow();
    await expect(createCoupleListItemRow(coupleId, { name: "Zero", amountCents: 0 })).rejects.toThrow();
    await expect(
      createCoupleListItemRow(coupleId, { name: "Ftp", amountCents: 100, url: "ftp://a.com" }),
    ).rejects.toThrow();
    // Válidos passam
    await createListItemRow(users.userA, { name: "Ok", amountCents: 100, url: "HTTPS://a.com" });
    await createCoupleListItemRow(coupleId, { name: "Ok", amountCents: 100, url: "http://a.com" });
  });

  it("os CHECKs por tipo recusam meta com link e pendência sem categoria", async () => {
    await expect(
      createListItemRow(users.userA, { kind: "goal", name: "Apê", amountCents: 1000, url: "https://a.com" }),
    ).rejects.toThrow();
    await expect(
      createListItemRow(users.userA, { kind: "pending", name: "Carro", amountCents: 1000, categoryId: null }),
    ).rejects.toThrow();
  });

  it("excluir o item de uma meta anula a origem e mantém o Total", async () => {
    const item = await createListItemRow(users.userA, { kind: "goal", name: "Apê", amountCents: 500_000 });
    const { id } = await createGoalRow(users.userA, {
      name: "Apê",
      amountCents: 1000,
      listItemId: item.id,
      listItemTotalCents: 500_000,
    });
    await prisma.listItem.delete({ where: { id: item.id } });
    const goal = await prisma.goal.findUniqueOrThrow({ where: { id } });
    expect(goal.listItemId).toBeNull();
    expect(goal.listItemTotal?.toString()).toBe("5000");
  });

  it("o mesmo desejo entra uma vez por mês e pode entrar em outro mês", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const row = { name: "Camisa", amountCents: 12000, categoryId, part: "free" as const, listItemId: wish.id };
    await createExpenseRow(users.userA, row);
    await expect(createExpenseRow(users.userA, row)).rejects.toThrow();
    await createExpenseRow(users.userA, { ...row, month: "2026-12-01" });
    // Gastos sem origem não são afetados pelo índice
    await createExpenseRow(users.userA, { name: "Livre", amountCents: 100, categoryId, part: "free" });
    await createExpenseRow(users.userA, { name: "Livre", amountCents: 100, categoryId, part: "free" });
  });

  it("o mesmo desejo do casal entra uma vez por planejamento", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const november = await createCouplePlanningRow(coupleId, "2026-11-01", { confirmed: true });
    const december = await createCouplePlanningRow(coupleId, "2026-12-01", { confirmed: true });
    const data = { group: "free" as const, name: "Sofá", amount: "1000.00", categoryId, coupleListItemId: wish.id };
    await prisma.coupleExpense.create({ data: { ...data, couplePlanningId: november.id, position: 0 } });
    await expect(
      prisma.coupleExpense.create({ data: { ...data, couplePlanningId: november.id, position: 1 } }),
    ).rejects.toThrow();
    await prisma.coupleExpense.create({ data: { ...data, couplePlanningId: december.id, position: 0 } });
  });

  it("excluir o desejo deixa o gasto com a origem nula", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
    const expense = await createExpenseRow(users.userA, {
      name: "Camisa",
      amountCents: 12000,
      categoryId,
      part: "free",
      listItemId: wish.id,
    });
    await prisma.listItem.delete({ where: { id: wish.id } });
    const row = await prisma.expense.findUniqueOrThrow({ where: { id: expense.id } });
    expect(row.listItemId).toBeNull();

    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const coupleListItem = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const planning = await createCouplePlanningRow(coupleId, undefined, { confirmed: true });
    const coupleExpense = await prisma.coupleExpense.create({
      data: {
        couplePlanningId: planning.id,
        group: "free",
        name: "Sofá",
        amount: "1000.00",
        categoryId,
        position: 0,
        coupleListItemId: coupleListItem.id,
      },
    });
    await prisma.coupleListItem.delete({ where: { id: coupleListItem.id } });
    const coupleRow = await prisma.coupleExpense.findUniqueOrThrow({ where: { id: coupleExpense.id } });
    expect(coupleRow.coupleListItemId).toBeNull();
  });
});
