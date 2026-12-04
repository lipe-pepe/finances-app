import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleSplitRow,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// RLS das tabelas da feature 020 (T023 e T040): pela API do Supabase, com a sessão de cada usuário.
// A divisão só é lida pelos membros do casal ativo; ninguém escreve pelo cliente.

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

describe("RLS de couple_split_settings", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createCoupleSplitRow(coupleId, { mode: "equal", updatedBy: users.userA });
  });

  it("os dois membros leem a divisão do casal", async () => {
    for (const email of [TEST_USERS.a, TEST_USERS.b]) {
      const client = await sessionClientFor(email);
      const { data } = await client.from("couple_split_settings").select("mode");
      expect(data).toEqual([{ mode: "equal" }]);
    }
  });

  it("quem não é do casal não vê nada", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    const { data } = await client.from("couple_split_settings").select("mode");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const insert = await client.from("couple_split_settings").insert({
      couple_id: coupleId,
      month: "2026-12-01",
      mode: "custom",
      custom_user_id: users.userA,
      custom_percent: 100,
      updated_by: users.userA,
    });
    expect(insert.error).not.toBeNull();

    await client.from("couple_split_settings").update({ mode: "proportional" }).eq("couple_id", coupleId);
    await client.from("couple_split_settings").delete().eq("couple_id", coupleId);
    const { data } = await client.from("couple_split_settings").select("mode");
    expect(data).toEqual([{ mode: "equal" }]);
  });
});
