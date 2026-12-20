import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_PASSWORD, TEST_USERS, createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// RLS dos emails de fechamento (feature 026, T007): pela API do Supabase, com a sessão de cada usuário.

async function sessionClientFor(email: string) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error) throw error;
  return client;
}

describe("RLS dos emails de fechamento", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    await prisma.emailPreference.createMany({
      data: [{ userId: users.userA }, { userId: users.userB, closingEmailsEnabled: false }],
    });
    await prisma.closingEmailDelivery.create({
      data: {
        userId: users.userA,
        kind: "last_day",
        month: new Date("2026-11-01"),
        view: "individual",
        status: "sent",
      },
    });
  });

  it("cada pessoa lê só a própria preferência", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("email_preferences").select("user_id, closing_emails_enabled");
    expect(data).toEqual([{ user_id: users.userA, closing_emails_enabled: true }]);
  });

  it("não lê a preferência de outra pessoa", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("email_preferences").select("user_id").eq("user_id", users.userB);
    expect(data).toEqual([]);
  });

  it("não lê nenhuma linha dos envios, nem a própria", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("closing_email_deliveries").select("id");
    expect(data ?? []).toEqual([]);
  });

  it("não grava na preferência pela API (a escrita é só do servidor)", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    await client.from("email_preferences").update({ closing_emails_enabled: false }).eq("user_id", users.userA);
    const row = await prisma.emailPreference.findUniqueOrThrow({ where: { userId: users.userA } });
    expect(row.closingEmailsEnabled).toBe(true);
  });
});
