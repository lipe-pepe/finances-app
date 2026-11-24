import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleWithInvite,
  createCouplePlanningRow,
  createIncomeRow,
  createTestUsers,
  freezeTestClock,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { loadHomeMonth } from "@/features/home/actions";

// Server Action de leitura da Home (feature 009, T022)

const NOT_FOUND = { ok: false, error: { code: "NOT_FOUND" } };

describe("loadHomeMonth", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock();
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
    await createIncomeRow(users.userA, { name: "Setembro", amountCents: 300000, month: "2026-09-01" });
    await createIncomeRow(users.userA, { name: "Novembro", amountCents: 100000 });
  });

  afterEach(() => vi.useRealTimers());

  it("devolve os dados de um mês da lista do usuário", async () => {
    const result = await loadHomeMonth("2026-09-01");
    expect(result).toMatchObject({
      ok: true,
      data: {
        individual: { month: "2026-09-01", status: "closed", limits: { revenueCents: 300000 } },
        couple: null,
      },
    });
    await expect(loadHomeMonth("2026-10-01")).resolves.toMatchObject({
      ok: true,
      data: { individual: { status: "closedUnplanned" } },
    });
  });

  it("com casal, devolve também a aba Casal do mês (feature 014)", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, "2026-09-01", { confirmed: true });
    const result = await loadHomeMonth("2026-09-01");
    expect(result).toMatchObject({
      ok: true,
      data: { couple: { month: "2026-09-01", status: "closed" } },
    });
  });

  it("um mês só do casal também é aceito para quem não tem renda nele", async () => {
    const { coupleId } = await createCoupleWithInvite(users.userA, users.userB);
    await createCouplePlanningRow(coupleId, "2026-07-01", { confirmed: true });
    mockAuthenticatedUser(users.userB);
    await expect(loadHomeMonth("2026-07-01")).resolves.toMatchObject({
      ok: true,
      data: { couple: { status: "closed" } },
    });
  });

  it.each(["2026-12-01", "2026-08-01", "2026-11-15", "novembro", 42, null])(
    "recusa %j com NOT_FOUND",
    async (month) => {
      await expect(loadHomeMonth(month)).resolves.toEqual(NOT_FOUND);
    },
  );

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(loadHomeMonth("2026-11-01")).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("usuário B não lê os meses de A", async () => {
    mockAuthenticatedUser(users.userB);
    await expect(loadHomeMonth("2026-09-01")).resolves.toEqual(NOT_FOUND);
  });
});
