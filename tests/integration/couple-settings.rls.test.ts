import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCouplePlanningRow,
  createCoupleSplitRow,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  prisma,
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

describe("RLS de couple_share_snapshots e do casal desfeito", () => {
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
    await createCouplePlanningRow(coupleId, "2026-10-01", { expensesSaved: true });
    for (const userId of [users.userA, users.userB]) {
      await prisma.coupleShareSnapshot.create({
        data: { userId, month: new Date("2026-10-01"), coupleId, essentials: "10", free: "0", goals: "0" },
      });
    }
    // Parceria desfeita: sem membros, com os dados guardados
    await prisma.coupleMember.deleteMany({ where: { coupleId } });
    await prisma.couple.update({ where: { id: coupleId }, data: { dissolvedAt: new Date() } });
  });

  it("cada pessoa lê só a própria parte congelada e ninguém escreve", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("couple_share_snapshots").select("user_id");
    expect(data).toEqual([{ user_id: users.userA }]);

    const insert = await client.from("couple_share_snapshots").insert({
      user_id: users.userA,
      month: "2026-09-01",
      couple_id: coupleId,
      essentials: 1,
      free: 0,
      goals: 0,
    });
    expect(insert.error).not.toBeNull();

    const outsider = await sessionClientFor(TEST_USERS.c);
    expect((await outsider.from("couple_share_snapshots").select("user_id")).data).toEqual([]);
  });

  it("o ex-membro não lê mais os dados do casal desfeito", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    for (const table of [
      "couple_plannings",
      "couple_expenses",
      "couple_goals",
      "couple_actual_expenses",
      "couple_split_settings",
    ]) {
      const { data } = await client.from(table).select("*");
      expect(data, table).toEqual([]);
    }
  });
});

