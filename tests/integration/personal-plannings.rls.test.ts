import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  TEST_PASSWORD,
  TEST_USERS,
  createPersonalPlanningRow,
  createTestUsers,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// RLS de personal_plannings (feature 015, T005): pela API do Supabase, com a sessão de cada usuário.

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

describe("RLS do planejamento individual confirmado", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    await createPersonalPlanningRow(users.userA, TEST_MONTH);
    await createPersonalPlanningRow(users.userB, TEST_MONTH);
  });

  it("o usuário lê só as próprias linhas, nunca as do parceiro", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("personal_plannings").select("user_id");
    expect(data).toEqual([{ user_id: users.userA }]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);

    const insert = await client
      .from("personal_plannings")
      .insert({ user_id: users.userA, month: "2026-12-01" });
    expect(insert.error).not.toBeNull();

    const update = await client
      .from("personal_plannings")
      .update({ confirmed_at: null })
      .eq("user_id", users.userA)
      .select("user_id");
    expect(update.data ?? []).toEqual([]);

    const del = await client.from("personal_plannings").delete().eq("user_id", users.userA).select("user_id");
    expect(del.data ?? []).toEqual([]);
  });
});
