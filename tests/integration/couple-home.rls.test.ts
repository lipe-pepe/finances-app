import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleActualExpenseRow,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  getAnyCategory,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// RLS dos gastos realizados do casal (feature 014, T005): pela API do Supabase, com a sessão de
// cada usuário. Só os membros leem; ninguém escreve pelo cliente (FR-023, SC-006).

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

describe("RLS dos gastos realizados do casal", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;
  let categoryId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
    ({ id: categoryId } = await getAnyCategory());
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createCoupleActualExpenseRow(coupleId, users.userA, {
      name: "Mercado",
      amountCents: 5000,
      categoryId,
      spentOn: "2026-11-10",
    });
  });

  it("os dois membros leem os gastos do casal", async () => {
    for (const email of [TEST_USERS.a, TEST_USERS.b]) {
      const client = await sessionClientFor(email);
      const { data } = await client.from("couple_actual_expenses").select("name");
      expect(data).toEqual([{ name: "Mercado" }]);
    }
  });

  it("quem não é do casal não vê nada", async () => {
    expect(userC).toBeTruthy();
    const client = await sessionClientFor(TEST_USERS.c);
    const { data } = await client.from("couple_actual_expenses").select("name");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);

    const insert = await client.from("couple_actual_expenses").insert({
      couple_id: coupleId,
      user_id: users.userA,
      name: "Invasor",
      amount: 1,
      category_id: categoryId,
      spent_on: "2026-11-10",
    });
    expect(insert.error).not.toBeNull();

    // Sem política de escrita, update e delete não alteram nenhuma linha (sem erro, sem efeito)
    await client.from("couple_actual_expenses").update({ name: "Mudou" }).eq("couple_id", coupleId);
    await client.from("couple_actual_expenses").delete().eq("couple_id", coupleId);

    const { data } = await client.from("couple_actual_expenses").select("name");
    expect(data).toEqual([{ name: "Mercado" }]);
  });
});
