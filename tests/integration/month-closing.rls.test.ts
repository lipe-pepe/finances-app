import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// RLS do Fechamento do mês (feature 025, T005): pela API do Supabase, com a sessão de cada usuário.
// Só leitura: membros leem o acerto do casal e cada pessoa lê só as próprias dispensas.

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

describe("RLS do Fechamento do mês", () => {
  let users: TestUsers;
  let coupleId: string;
  const month = "2026-11-01";

  beforeAll(async () => {
    users = await createTestUsers();
    await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await prisma.coupleSettlement.create({ data: { coupleId, month: new Date(month) } });
    await prisma.closingDismissal.create({
      data: { userId: users.userA, month: new Date(month), view: "couple" },
    });
  });

  it("os dois membros leem o acerto do casal", async () => {
    for (const email of [TEST_USERS.a, TEST_USERS.b]) {
      const client = await sessionClientFor(email);
      const { data } = await client.from("couple_settlements").select("month");
      expect(data).toEqual([{ month }]);
    }
  });

  it("quem não é do casal não vê o acerto", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    const { data } = await client.from("couple_settlements").select("month");
    expect(data).toEqual([]);
  });

  it("cada pessoa lê só as próprias dispensas", async () => {
    const own = await sessionClientFor(TEST_USERS.a);
    const { data: ownRows } = await own.from("closing_dismissals").select("view");
    expect(ownRows).toEqual([{ view: "couple" }]);

    const other = await sessionClientFor(TEST_USERS.b);
    const { data: otherRows } = await other.from("closing_dismissals").select("view");
    expect(otherRows).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga em nenhuma das duas tabelas", async () => {
    const client = await sessionClientFor(TEST_USERS.a);

    const settlementInsert = await client
      .from("couple_settlements")
      .insert({ couple_id: coupleId, month: "2026-10-01" });
    expect(settlementInsert.error).not.toBeNull();
    const dismissalInsert = await client
      .from("closing_dismissals")
      .insert({ user_id: users.userA, month: "2026-10-01", view: "individual" });
    expect(dismissalInsert.error).not.toBeNull();

    // Sem política de escrita, update e delete não alteram nenhuma linha (sem erro, sem efeito)
    await client.from("couple_settlements").delete().eq("couple_id", coupleId);
    await client.from("closing_dismissals").update({ view: "individual" }).eq("user_id", users.userA);
    await client.from("closing_dismissals").delete().eq("user_id", users.userA);

    expect(await prisma.coupleSettlement.count()).toBe(1);
    const dismissals = await prisma.closingDismissal.findMany();
    expect(dismissals).toHaveLength(1);
    expect(dismissals[0].view).toBe("couple");
  });
});
