import { createHash } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCoupleRows,
  createTestUsers,
  freezeTestClock,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { createPartnerInvite } from "@/features/couple/actions";

// Server Action de convite de parceiro (feature 011, T009)

describe("createPartnerInvite", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    freezeTestClock("2026-11-14T12:00:00Z");
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  afterEach(() => vi.useRealTimers());

  it("gera um token de 43 caracteres, válido por 7 dias, e grava só o hash", async () => {
    const result = await createPartnerInvite();
    if (!result.ok) throw new Error("esperava sucesso");
    expect(result.data.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.data.expiresAt).toBe("2026-11-21T12:00:00.000Z");

    const row = await prisma.partnerInvite.findFirstOrThrow();
    expect(row).toMatchObject({ inviterId: users.userA, status: "pending" });
    expect(row.tokenHash).toBe(createHash("sha256").update(result.data.token).digest("hex"));
    expect(JSON.stringify(row)).not.toContain(result.data.token);
  });

  it("um novo convite substitui o anterior (FR-006)", async () => {
    await createPartnerInvite();
    await createPartnerInvite();
    const rows = await prisma.partnerInvite.findMany({ orderBy: { createdAt: "asc" } });
    expect(rows.map((row) => row.status)).toEqual(["replaced", "pending"]);
  });

  it("usuário que já tem casal não gera convite", async () => {
    await createCoupleRows(users.userA, users.userB);
    await expect(createPartnerInvite()).resolves.toEqual({
      ok: false,
      error: { code: "VALIDATION", fieldErrors: { invite: ["couple.errors.alreadyPaired"] } },
    });
    expect(await prisma.partnerInvite.count()).toBe(0);
  });

  it("sem sessão devolve UNAUTHENTICATED", async () => {
    mockAuthenticatedUser(null);
    await expect(createPartnerInvite()).resolves.toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });
});
