import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/unsubscribe/[token]/route";
import { ensureUnsubscribeToken, getEmailPreference } from "@/features/closing-emails/preferences";
import { createCoupleRows, createTestUsers, resetDatabase, type TestUsers } from "../setup/db";

// POST /api/unsubscribe/[token] (feature 026, T042, contracts/endpoints.md §2)

function call(token: string) {
  return POST(
    new Request(`http://localhost/api/unsubscribe/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "List-Unsubscribe=One-Click",
    }),
    { params: Promise.resolve({ token }) },
  );
}

describe("POST /api/unsubscribe/[token]", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("token válido: 200 e desligado, sem precisar de sessão", async () => {
    const token = await ensureUnsubscribeToken(users.userA);
    const response = await call(token);
    expect(response.status).toBe(200);
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
  });

  it("segunda chamada: 200 de novo (idempotente)", async () => {
    const token = await ensureUnsubscribeToken(users.userA);
    await call(token);
    expect((await call(token)).status).toBe(200);
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
  });

  it.each(["abc", "00000000-0000-4000-8000-000000000000"])(
    "token %s: 404 e nada muda",
    async (token) => {
      await ensureUnsubscribeToken(users.userA);
      expect((await call(token)).status).toBe(404);
      expect((await getEmailPreference(users.userA)).enabled).toBe(true);
    },
  );

  it("a outra pessoa do casal continua ligada", async () => {
    await createCoupleRows(users.userA, users.userB);
    const tokenA = await ensureUnsubscribeToken(users.userA);
    await ensureUnsubscribeToken(users.userB);
    await call(tokenA);
    expect((await getEmailPreference(users.userA)).enabled).toBe(false);
    expect((await getEmailPreference(users.userB)).enabled).toBe(true);
  });
});
