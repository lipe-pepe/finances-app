import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH,
  createCoupleListItemRow,
  createCouplePlanningRow,
  createCoupleWithInvite,
  createListItemRow,
  createPersonalPlanningRow,
  createTestUsers,
  freezeTestClock,
  getAnyCategory,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// Listas no planejamento (feature 023): tipo por seção, origem e "Total" das metas.
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createCouplePlannedItem, saveCouplePlannedExpenses } from "@/features/couple-planning/actions";
import { getCoupleExpensesStep, getCouplePlanPageData } from "@/features/couple-planning/queries";
import { createGoal, updateGoal } from "@/features/goals/actions";
import { addListItemToPlanning, createListItem, deleteListItem, updateListItem } from "@/features/lists/actions";
import { getListItems } from "@/features/lists/queries";
import { savePersonalPlannedExpenses } from "@/features/personal-planning/actions";
import { getPersonalExpensesStep } from "@/features/personal-planning/queries";
import { getPlanningData } from "@/features/planning/queries";

let users: TestUsers;
let categoryId: string;

beforeAll(async () => {
  users = await createTestUsers();
  ({ id: categoryId } = await getAnyCategory("Moradia"));
});

beforeEach(async () => {
  await resetDatabase();
  mockAuthenticatedUser(users.userA);
});

const apartment = () =>
  createListItemRow(users.userA, { kind: "goal", name: "Apartamento", amountCents: 30_000_000 });

describe("itens por tipo", () => {
  it("grava o tipo; meta aceita sem categoria e descarta o link", async () => {
    const result = await createListItem({
      kind: "goal",
      scope: "individual",
      name: "Apartamento",
      amount: "300.000,00",
      url: "loja.com",
    });
    expect(result.ok).toBe(true);
    expect(await prisma.listItem.findFirst({ where: { userId: users.userA } })).toMatchObject({
      kind: "goal",
      categoryId: null,
      url: null,
    });
    expect((await getListItems(users.userA, "individual", TEST_MONTH))?.goal).toHaveLength(1);
  });

  it("editar ou excluir informando outra lista não alcança o item", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 1000 });
    const notFound = { ok: false, error: { code: "NOT_FOUND" } };
    expect(
      await updateListItem({
        kind: "pending",
        scope: "individual",
        id: wish.id,
        name: "X",
        amount: "1,00",
        categoryId,
      }),
    ).toEqual(notFound);
    expect(await deleteListItem({ scope: "individual", id: wish.id })).toEqual({ ok: true });
  });

  it("pendência vira gasto essencial; meta não vira gasto", async () => {
    const pending = await createListItemRow(users.userA, { kind: "pending", name: "Carro", amountCents: 1000 });
    const input = { scope: "individual", month: TEST_MONTH } as const;
    expect((await addListItemToPlanning({ ...input, listItemId: pending.id })).ok).toBe(true);
    expect(await prisma.expense.findFirst({ where: { listItemId: pending.id } })).toMatchObject({
      part: "essentials",
    });
    const goal = await apartment();
    expect(await addListItemToPlanning({ ...input, listItemId: goal.id })).toEqual({
      ok: false,
      error: { code: "LIST_ITEM_NOT_FOUND" },
    });
  });
});

describe("meta vinda da lista", () => {
  const input = () => ({ name: "Apartamento", amount: "1.500,00" });

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    expect(await createGoal(input())).toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
  });

  it("grava origem e Total; editar não os muda e excluir o item mantém o Total", async () => {
    const item = await apartment();
    const result = await createGoal({ ...input(), listItemId: item.id });
    expect(result.ok).toBe(true);
    const goal = await prisma.goal.findFirstOrThrow({ where: { userId: users.userA } });
    expect(goal.listItemId).toBe(item.id);
    expect(goal.listItemTotal?.toString()).toBe("300000");
    expect(goal.amount.toString()).toBe("1500");

    await updateGoal(goal.id, { name: "Casa", amount: "10,00" });
    await deleteListItem({ scope: "individual", id: item.id });
    const after = await prisma.goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect(after.listItemId).toBeNull();
    expect(after.listItemTotal?.toString()).toBe("300000");
  });

  it("recusa item de outro tipo ou de outra pessoa e a repetição no mês", async () => {
    const wish = await createListItemRow(users.userA, { name: "Camisa", amountCents: 1000 });
    const other = await createListItemRow(users.userB, { kind: "goal", name: "Deles", amountCents: 1000 });
    for (const listItemId of [wish.id, other.id]) {
      expect(await createGoal({ ...input(), listItemId })).toEqual({
        ok: false,
        error: { code: "LIST_ITEM_NOT_FOUND" },
      });
    }
    const item = await apartment();
    await createGoal({ ...input(), listItemId: item.id });
    expect(await createGoal({ ...input(), listItemId: item.id })).toEqual({
      ok: false,
      error: { code: "LIST_ITEM_ALREADY_PLANNED" },
    });
  });

  it("na página do casal grava a origem do casal e o Total, para as duas pessoas", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    const item = await createCoupleListItemRow(coupleId, { kind: "goal", name: "Apê", amountCents: 500_000 });
    mockAuthenticatedUser(users.userB);
    const result = await createCouplePlannedItem({
      month: TEST_MONTH,
      group: "goals",
      name: "Apê",
      amountCents: 1000,
      categoryId: null,
      listItemId: item.id,
    });
    expect(result.ok).toBe(true);
    expect(await prisma.coupleGoal.findFirstOrThrow()).toMatchObject({ coupleListItemId: item.id });
    expect((await getListItems(users.userA, "couple", TEST_MONTH))?.goal[0].plannedThisMonth).toBe(true);
  });
});

describe("etapas de gastos com origem", () => {
  const notFound = { ok: false, error: { code: "LIST_ITEM_NOT_FOUND" } };

  async function drafts() {
    const pending = await createListItemRow(users.userA, { kind: "pending", name: "Carro", amountCents: 1000 });
    const goal = await apartment();
    return {
      pending,
      essentials: [{ name: "Carro", amountCents: 1000, categoryId, listItemId: pending.id }],
      goals: [
        { name: "Apê", amountCents: 1000, categoryId: null, listItemId: goal.id, listItemTotalCents: 700 },
        // Item já excluído: o Total continua sem origem
        { name: "Antiga", amountCents: 1000, categoryId: null, listItemId: null, listItemTotalCents: 900 },
      ],
    };
  }

  it("individual: grava a origem e o Total, e recusa o tipo errado no grupo", async () => {
    await createPersonalPlanningRow(users.userA, TEST_MONTH, { incomeSaved: true });
    const { pending, essentials, goals } = await drafts();
    const base = { month: TEST_MONTH, essentials, free: [], goals };
    expect(await savePersonalPlannedExpenses({ ...base, essentials: [], free: essentials })).toEqual(notFound);
    expect((await savePersonalPlannedExpenses(base)).ok).toBe(true);
    expect(await prisma.expense.findFirst({ where: { userId: users.userA } })).toMatchObject({
      listItemId: pending.id,
    });
    const saved = await prisma.goal.findMany({ where: { userId: users.userA }, orderBy: { createdAt: "asc" } });
    expect(saved.map((goal) => goal.listItemTotal?.toString())).toEqual(["7", "9"]);
  });

  it("casal: item de outro tipo ou de outro dono é recusado", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
    const individual = await createListItemRow(users.userA, { kind: "pending", name: "Meu", amountCents: 1000 });
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 1000 });
    for (const listItemId of [individual.id, wish.id]) {
      const essentials = [{ name: "X", amountCents: 1000, categoryId, listItemId }];
      expect(
        await saveCouplePlannedExpenses({ month: TEST_MONTH, essentials, free: [], goals: [] }),
      ).toEqual(notFound);
    }
  });
});

describe("casal: erros e leituras", () => {
  it("createCouplePlannedItem recusa outro tipo e a repetição; as leituras trazem origem e Total", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, TEST_MONTH, { confirmed: true });
    const wish = await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 1000 });
    const goal = await createCoupleListItemRow(coupleId, { kind: "goal", name: "Apê", amountCents: 500_000 });
    const input = {
      month: TEST_MONTH,
      group: "goals",
      name: "Apê",
      amountCents: 1000,
      categoryId: null,
    } as const;
    expect(await createCouplePlannedItem({ ...input, listItemId: wish.id })).toEqual({
      ok: false,
      error: { code: "LIST_ITEM_NOT_FOUND" },
    });
    await createCouplePlannedItem({ ...input, listItemId: goal.id });
    expect(await createCouplePlannedItem({ ...input, listItemId: goal.id })).toEqual({
      ok: false,
      error: { code: "LIST_ITEM_ALREADY_PLANNED" },
    });

    const expected = { listItemId: goal.id, listItemTotalCents: 500_000 };
    expect((await getCouplePlanPageData(users.userA, TEST_MONTH))?.goals[0]).toMatchObject(expected);
    expect((await getCoupleExpensesStep(users.userA, TEST_MONTH))?.current.goals[0]).toMatchObject(expected);
  });

  it("as leituras individuais trazem origem e Total", async () => {
    const item = await apartment();
    await createGoal({ name: "Apê", amount: "10,00", listItemId: item.id });
    const expected = { listItemId: item.id, listItemTotalCents: 30_000_000 };
    expect((await getPlanningData(users.userA, TEST_MONTH)).goals[0]).toMatchObject(expected);
    expect((await getPersonalExpensesStep(users.userA, TEST_MONTH)).current.goals[0]).toMatchObject(expected);
  });
});
