import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getEmailPreference } from "@/features/closing-emails/preferences";
import { createTestUsers, resetDatabase, type TestUsers } from "../setup/db";
import { mockAuthenticatedUser } from "../setup/mocks";

vi.mock("@/lib/auth", async () => (await import("../setup/mocks")).authModuleMock);

import { updateClosingEmailsPreference } from "@/features/closing-emails/actions";

// Server Action da preferência de emails (feature 026, T044, FR-020 e FR-021)

describe("updateClosingEmailsPreference", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    mockAuthenticatedUser(users.userA);
  });

  it("sem sessão: erro de autenticação", async () => {
    mockAuthenticatedUser(null);
    expect(await updateClosingEmailsPreference({ enabled: false })).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
  });

  it("valor que não é booleano: erro de validação", async () => {
    const result = await updateClosingEmailsPreference({ enabled: "sim" as unknown as boolean });
    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect((await getEmailPreference(users.userA)).enabled).toBe(true);
  });

  it("liga e desliga só a própria preferência", async () => {
    expect(await updateClosingEmailsPreference({ enabled: false })).toEqual({ ok: true, data: undefined });
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
    expect((await getEmailPreference(users.userB)).enabled).toBe(true);

    await updateClosingEmailsPreference({ enabled: true });
    expect((await getEmailPreference(users.userA)).enabled).toBe(true);
  });

  it("ignora um userId na entrada: vale sempre a sessão", async () => {
    await updateClosingEmailsPreference({ enabled: false, userId: users.userB } as never);
    expect((await getEmailPreference(users.userB)).enabled).toBe(true);
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
  });
});
