import { revalidatePath } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleSplitRow,
  createCoupleWithInvite,
  createTestUsers,
  freezeTestClock,
  prisma,
  resetDatabase,
  TEST_MONTH_DATE,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { saveCoupleSplit } from "@/features/couple-settings/actions";
import { getCoupleSettings } from "@/features/couple-settings/queries";
import { ROOT_LAYOUT_ROUTE } from "@/lib/app-routes";

// Server Action da divisão do casal (feature 020, T021). Relógio em 13/11/2026: o mês atual é novembro.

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
