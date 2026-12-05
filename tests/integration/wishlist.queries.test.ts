import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  createCoupleExpenseRow,
  createCouplePlanningRow,
  createCoupleWishRow,
  createCoupleWithInvite,
  createExpenseRow,
  createThirdTestUser,
  createTestUsers,
  createWishRow,
  getAnyCategory,
  prisma,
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
    // A categoria vem em todo desejo; sem informar, o helper usa "Outros" (feature 022, FR-022)
    expect(wishes?.every((wish) => wish.categoryName === "Outros" && wish.categoryId.length > 0)).toBe(true);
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

describe("getWishes do casal (T043)", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
    ({ id: categoryId } = await getAnyCategory("Outros"));
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
  });

  it("os dois membros veem os mesmos desejos, com o selo pelo planejamento do casal no mês", async () => {
    const planned = await createCoupleWishRow(coupleId, {
      name: "Sofá",
      amountCents: 100000,
      createdAt: new Date("2026-11-02T10:00:00Z"),
    });
    await createCoupleWishRow(coupleId, {
      name: "Mesa",
      amountCents: 50000,
      createdAt: new Date("2026-11-05T10:00:00Z"),
    });
    const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    await createCoupleExpenseRow(planning.id, {
      name: "Sofá",
      amountCents: 100000,
      categoryId,
      group: "free",
      coupleWishId: planned.id,
    });

    for (const userId of [users.userA, users.userB]) {
      const wishes = await getWishes(userId, "couple", TEST_MONTH);
      expect(wishes).toEqual([
        expect.objectContaining({ name: "Mesa", amountCents: 50000, plannedThisMonth: false, categoryName: "Outros" }),
        expect.objectContaining({ name: "Sofá", amountCents: 100000, plannedThisMonth: true, categoryName: "Outros" }),
      ]);
    }
  });

  it("o gasto de outro mês não acende o selo", async () => {
    const wish = await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000 });
    const october = await createCouplePlanningRow(coupleId, "2026-10-01", { confirmed: true });
    await createCoupleExpenseRow(october.id, {
      name: "Sofá",
      amountCents: 100000,
      categoryId,
      group: "free",
      coupleWishId: wish.id,
    });
    const wishes = await getWishes(users.userA, "couple", TEST_MONTH);
    expect(wishes?.[0].plannedThisMonth).toBe(false);
  });

  it("sem casal devolve null", async () => {
    expect(await getWishes(userC, "couple", TEST_MONTH)).toBeNull();
  });

  it("com o casal desfeito devolve null", async () => {
    await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000 });
    await prisma.coupleMember.deleteMany({ where: { coupleId } });
    await prisma.couple.update({ where: { id: coupleId }, data: { dissolvedAt: new Date() } });
    expect(await getWishes(users.userA, "couple", TEST_MONTH)).toBeNull();
  });
});
