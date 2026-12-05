import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  createExpenseRow,
  createTestUsers,
  createWishRow,
  getAnyCategory,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { getWishes } from "@/features/wishlist/queries";

// Leitura da lista de desejos (feature 021, T012): só os do dono, do mais recente ao mais antigo,
// com o selo do mês (plannedThisMonth).

describe("getWishes individual", () => {
  let users: TestUsers;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    ({ id: categoryId } = await getAnyCategory("Outros"));
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("devolve só os desejos do usuário, do mais recente ao mais antigo, em centavos", async () => {
    await createWishRow(users.userA, {
      name: "Antigo",
      amountCents: 1000,
      createdAt: new Date("2026-11-01T10:00:00Z"),
    });
    await createWishRow(users.userA, {
      name: "Novo",
      amountCents: 12050,
      url: "https://a.com",
      createdAt: new Date("2026-11-10T10:00:00Z"),
    });
    await createWishRow(users.userB, { name: "Do outro", amountCents: 500 });

    const wishes = await getWishes(users.userA, "individual", TEST_MONTH);
    expect(wishes).toEqual([
      expect.objectContaining({ name: "Novo", amountCents: 12050, url: "https://a.com", plannedThisMonth: false }),
      expect.objectContaining({ name: "Antigo", amountCents: 1000, url: null, plannedThisMonth: false }),
    ]);
  });

  it("plannedThisMonth só com um gasto do mês com aquele wish_id", async () => {
    const planned = await createWishRow(users.userA, { name: "Planejado", amountCents: 1000 });
    const lastMonth = await createWishRow(users.userA, { name: "Mês passado", amountCents: 1000 });
    await createExpenseRow(users.userA, {
      name: "Planejado",
      amountCents: 1000,
      categoryId,
      part: "free",
      wishId: planned.id,
    });
    await createExpenseRow(users.userA, {
      name: "Mês passado",
      amountCents: 1000,
      categoryId,
      part: "free",
      month: "2026-10-01",
      wishId: lastMonth.id,
    });

    const wishes = await getWishes(users.userA, "individual", TEST_MONTH);
    const byName = Object.fromEntries((wishes ?? []).map((wish) => [wish.name, wish.plannedThisMonth]));
    expect(byName).toEqual({ Planejado: true, "Mês passado": false });
  });
});
