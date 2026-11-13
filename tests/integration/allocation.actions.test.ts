import { revalidatePath } from "next/cache";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEST_MONTH_DATE,
  freezeTestClock,
  createTestUsers,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

// O mês atual das actions é calculado com o relógio: 13/11/2026 (feature 010)
beforeEach(() => freezeTestClock());
afterEach(() => vi.useRealTimers());

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { saveAllocation, savePresentSplit } from "@/features/allocation/actions";

describe("saveAllocation", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    vi.mocked(revalidatePath).mockClear();
    mockAuthenticatedUser(users.userA);
  });

  it("cria a divisão na primeira chamada e atualiza nas seguintes (última vence)", async () => {
    await expect(saveAllocation({ essentialPercentage: 70 })).resolves.toEqual({
      ok: true,
      data: { essentialPercentage: 70, parts: { essentials: 70, education: 0, free: 0 } },
    });
    await saveAllocation({ essentialPercentage: 65 });
    await saveAllocation({ essentialPercentage: 60 });
    const rows = await prisma.allocation.findMany();
    expect(rows).toEqual([expect.objectContaining({ userId: users.userA, essentialPercentage: 60 })]);
  });

  it("não chama revalidatePath (exceção no contrato)", async () => {
    await saveAllocation({ essentialPercentage: 40 });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("retorna VALIDATION para valores fora de 0–100", async () => {
    const result = await saveAllocation({ essentialPercentage: 101 });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(await prisma.allocation.count()).toBe(0);
  });

  it("retorna UNAUTHENTICATED sem sessão", async () => {
    mockAuthenticatedUser(null);
    await expect(saveAllocation({ essentialPercentage: 50 })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("salvar como A não altera a divisão de B", async () => {
    await prisma.allocation.create({ data: { month: TEST_MONTH_DATE, userId: users.userB, essentialPercentage: 20 } });
    await saveAllocation({ essentialPercentage: 90 });
    const allocationOfB = await prisma.allocation.findUniqueOrThrow({ where: { userId_month: { userId: users.userB, month: TEST_MONTH_DATE } } });
    expect(allocationOfB.essentialPercentage).toBe(20);
  });
});

describe("partes do Momento Presente (feature 006)", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("savePresentSplit grava Educação e Livre e devolve as três partes", async () => {
    await setAllocation(users.userA, { essentialPercentage: 70 });
    await expect(savePresentSplit({ educationPercentage: 5, freePercentage: 5 })).resolves.toEqual({
      ok: true,
      data: { parts: { essentials: 60, education: 5, free: 5 } },
    });
    await expect(prisma.allocation.findUnique({ where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } } })).resolves.toMatchObject({
      essentialPercentage: 70,
      educationPercentage: 5,
      freePercentage: 5,
    });
  });

  it("savePresentSplit sem linha cria a divisão com 50% de Momento Presente", async () => {
    await savePresentSplit({ educationPercentage: 10, freePercentage: 0 });
    await expect(prisma.allocation.findUnique({ where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } } })).resolves.toMatchObject({
      essentialPercentage: 50,
      educationPercentage: 10,
    });
  });

  it("savePresentSplit recusa partes que passam do Momento Presente", async () => {
    await setAllocation(users.userA, { essentialPercentage: 70 });
    await expect(savePresentSplit({ educationPercentage: 40, freePercentage: 40 })).resolves.toEqual({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: { freePercentage: ["validation.presentSplitExceeded"] },
      },
    });
    await expect(prisma.allocation.findUnique({ where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } } })).resolves.toMatchObject({
      educationPercentage: 0,
      freePercentage: 0,
    });
  });

  it("savePresentSplit sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(savePresentSplit({ educationPercentage: 5, freePercentage: 5 })).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("saveAllocation reajusta as partes na proporção (FR-008)", async () => {
    await setAllocation(users.userA, { essentialPercentage: 70, educationPercentage: 5, freePercentage: 5 });
    await expect(saveAllocation({ essentialPercentage: 35 })).resolves.toEqual({
      ok: true,
      data: { essentialPercentage: 35, parts: { essentials: 30, education: 3, free: 2 } },
    });
    await expect(prisma.allocation.findUnique({ where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } } })).resolves.toMatchObject({
      essentialPercentage: 35,
      educationPercentage: 3,
      freePercentage: 2,
    });
  });
});

describe("divisão por mês (feature 010)", () => {
  let users: TestUsers;
  const DECEMBER = new Date("2026-12-01T00:00:00.000Z");

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("grava a divisão no mês atual (caso 1)", async () => {
    await saveAllocation({ essentialPercentage: 70 });
    const rows = await prisma.allocation.findMany({ where: { userId: users.userA } });
    expect(rows.map((row) => row.month)).toEqual([TEST_MONTH_DATE]);
  });

  it("no mês novo cria a divisão de dezembro sem mudar a de novembro (caso 4)", async () => {
    await setAllocation(users.userA, { essentialPercentage: 70, educationPercentage: 10 });
    freezeTestClock("2026-12-02T15:00:00Z");
    const result = await saveAllocation({ essentialPercentage: 60 });
    // O mês novo parte do padrão: tudo em Gastos Essenciais (FR-005)
    expect(result).toEqual({
      ok: true,
      data: { essentialPercentage: 60, parts: { essentials: 60, education: 0, free: 0 } },
    });
    await expect(
      prisma.allocation.findUniqueOrThrow({
        where: { userId_month: { userId: users.userA, month: TEST_MONTH_DATE } },
      }),
    ).resolves.toMatchObject({ essentialPercentage: 70, educationPercentage: 10 });
    await expect(
      prisma.allocation.findUniqueOrThrow({
        where: { userId_month: { userId: users.userA, month: DECEMBER } },
      }),
    ).resolves.toMatchObject({ essentialPercentage: 60 });
  });

  it("valida as partes contra o Momento Presente do mês atual", async () => {
    await setAllocation(users.userA, { essentialPercentage: 90 });
    freezeTestClock("2026-12-02T15:00:00Z");
    // Em dezembro, sem divisão, o Momento Presente é o padrão (50%)
    const result = await savePresentSplit({ educationPercentage: 40, freePercentage: 20 });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "VALIDATION",
        fieldErrors: { freePercentage: ["validation.presentSplitExceeded"] },
      },
    });
  });
});
