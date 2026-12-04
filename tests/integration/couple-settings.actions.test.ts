import { revalidatePath } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  createCoupleSplitRow,
  createCoupleWithInvite,
  createIncomeRow,
  getAnyCategory,
  createTestUsers,
  freezeTestClock,
  prisma,
  resetDatabase,
  TEST_MONTH_DATE,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { getCouple } from "@/features/couple/queries";
import { dissolveCouple, saveCoupleSplit } from "@/features/couple-settings/actions";
import { fromDbDate } from "@/lib/calendar";
import { getCoupleSettings } from "@/features/couple-settings/queries";
import { ROOT_LAYOUT_ROUTE } from "@/lib/app-routes";

// Server Actions da seção Casal (feature 020, T021 e T037). Relógio em 13/11/2026: o mês atual é novembro.

describe("saveCoupleSplit", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    freezeTestClock();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    // A convidou, B aceitou: A é a pessoa da esquerda do slider
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    mockAuthenticatedUser(users.userB);
  });

  const rows = () => prisma.coupleSplitSetting.findMany({ where: { coupleId }, orderBy: { month: "asc" } });

  it("sem sessão devolve UNAUTHENTICATED e não grava", async () => {
    mockAuthenticatedUser(null);
    await expect(saveCoupleSplit({ mode: "equal" })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    expect(await rows()).toHaveLength(0);
  });

  it.each([
    ["modo desconhecido", { mode: "half" }],
    ["personalizado sem porcentagem", { mode: "custom" }],
    ["porcentagem 101", { mode: "custom", leftPercent: 101 }],
    ["porcentagem quebrada", { mode: "custom", leftPercent: 50.5 }],
  ])("recusa %s com VALIDATION", async (_label, input) => {
    const result = await saveCoupleSplit(input);
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await rows()).toHaveLength(0);
  });

  it("sem casal devolve o erro notPaired", async () => {
    await resetDatabase();
    await expect(saveCoupleSplit({ mode: "equal" })).resolves.toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { split: ["couple.errors.notPaired"] } },
    });
  });

  it("meio a meio grava a linha do mês atual e revalida o layout", async () => {
    await expect(saveCoupleSplit({ mode: "equal" })).resolves.toEqual({ ok: true, data: undefined });
    expect(await rows()).toMatchObject([
      { month: TEST_MONTH_DATE, mode: "equal", customUserId: null, customPercent: null, updatedBy: users.userB },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith(ROOT_LAYOUT_ROUTE, "layout");
  });

  it("personalizado grava a porcentagem de quem convidou (a esquerda do slider)", async () => {
    await saveCoupleSplit({ mode: "custom", leftPercent: 70 });
    expect(await rows()).toMatchObject([{ mode: "custom", customUserId: users.userA, customPercent: 70 }]);
  });

  it("salvar de novo no mesmo mês sobrescreve a linha", async () => {
    await saveCoupleSplit({ mode: "custom", leftPercent: 70 });
    await saveCoupleSplit({ mode: "custom", leftPercent: 40 });
    expect(await rows()).toMatchObject([{ mode: "custom", customPercent: 40 }]);
  });

  it("trocar para outro modo mantém a porcentagem lembrada (FR-023)", async () => {
    await createCoupleSplitRow(coupleId, {
      month: "2026-10-01",
      mode: "custom",
      customUserId: users.userB,
      customPercent: 65,
      updatedBy: users.userA,
    });
    await saveCoupleSplit({ mode: "proportional" });
    const [october, november] = await rows();
    expect(october).toMatchObject({ mode: "custom", customPercent: 65 });
    expect(november).toMatchObject({ mode: "proportional", customUserId: users.userB, customPercent: 65 });
  });

  it("o parceiro vê a mesma divisão (FR-018)", async () => {
    await saveCoupleSplit({ mode: "custom", leftPercent: 70 });
    mockAuthenticatedUser(users.userA);
    const settings = await getCoupleSettings(users.userA);
    expect(settings?.rule).toEqual({ mode: "custom", customUserId: users.userA, customPercent: 70 });
    expect(settings?.initialLeftPercent).toBe(70);
  });
});

describe("dissolveCouple", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    freezeTestClock();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  /** Casal A (convidou, 6.000) e B (aceitou, 4.000) com Gastos salva em outubro e novembro. */
  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    const housing = await getAnyCategory("Moradia");
    for (const month of ["2026-10-01", "2026-11-01"]) {
      await createIncomeRow(users.userA, { name: "Salário", amountCents: 600_000, month });
      await createIncomeRow(users.userB, { name: "Freela", amountCents: 400_000, month });
      const planning = await createCouplePlanningRow(coupleId, month, { expensesSaved: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 100_000, categoryId: housing.id });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 10_000 });
    }
    // Em outubro a divisão era meio a meio
    await createCoupleSplitRow(coupleId, { month: "2026-10-01", mode: "equal", updatedBy: users.userA });
    mockAuthenticatedUser(users.userA);
  });

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(dissolveCouple()).resolves.toEqual({ ok: false, error: { code: "UNAUTHENTICATED" } });
    expect(await prisma.coupleMember.count()).toBe(2);
  });

  it("sem casal devolve notPaired", async () => {
    await resetDatabase();
    await expect(dissolveCouple()).resolves.toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { couple: ["couple.errors.notPaired"] } },
    });
  });

  it("desfaz para os dois, guarda os dados e congela só os meses anteriores", async () => {
    await expect(dissolveCouple()).resolves.toEqual({ ok: true, data: undefined });
    expect(revalidatePath).toHaveBeenCalledWith(ROOT_LAYOUT_ROUTE, "layout");

    expect(await prisma.coupleMember.count()).toBe(0);
    const couple = await prisma.couple.findUniqueOrThrow({ where: { id: coupleId } });
    expect(couple.dissolvedAt).not.toBeNull();
    // Nada do casal é apagado (FR-015)
    expect(await prisma.couplePlanning.count({ where: { coupleId } })).toBe(2);
    expect(await prisma.coupleSplitSetting.count({ where: { coupleId } })).toBe(1);

    const snapshots = await prisma.coupleShareSnapshot.findMany({ orderBy: { userId: "asc" } });
    expect(snapshots.map((row) => [row.userId, fromDbDate(row.month)])).toEqual(
      [users.userA, users.userB].sort().map((id) => [id, "2026-10-01"]),
    );
    // Outubro com a divisão daquele mês (meio a meio)
    for (const row of snapshots) {
      expect([row.essentials.toString(), row.goals.toString()]).toEqual(["500", "50"]);
    }

    await expect(getCouple(users.userA)).resolves.toBeNull();
    await expect(getCouple(users.userB)).resolves.toBeNull();
  });

  it("o ex-parceiro que tenta desfazer depois recebe notPaired", async () => {
    await dissolveCouple();
    mockAuthenticatedUser(users.userB);
    await expect(dissolveCouple()).resolves.toMatchObject({
      ok: false,
      error: { fieldErrors: { couple: ["couple.errors.notPaired"] } },
    });
  });
});
