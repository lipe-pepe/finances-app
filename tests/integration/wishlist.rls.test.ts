import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleWishRow,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  createWishRow,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";

// RLS da lista de desejos (feature 021, T013): pela API do Supabase, com a sessão de cada usuário.
// Só leitura: o dono lê os próprios desejos e os membros leem os do casal; ninguém escreve pelo
// cliente.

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

describe("RLS dos desejos individuais", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
    await createWishRow(users.userA, { name: "Camisa", amountCents: 12000 });
  });

  it("o dono lê os próprios desejos", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("wishes").select("name");
    expect(data).toEqual([{ name: "Camisa" }]);
  });

  it("outro usuário não lê", async () => {
    const client = await sessionClientFor(TEST_USERS.b);
    const { data } = await client.from("wishes").select("name");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const insert = await client
      .from("wishes")
      .insert({ user_id: users.userA, name: "Invasor", amount: 1 });
    expect(insert.error).not.toBeNull();

    // Sem política de escrita, update e delete não alteram nenhuma linha
    await client.from("wishes").update({ name: "Mudou" }).eq("user_id", users.userA);
    await client.from("wishes").delete().eq("user_id", users.userA);
    const rows = await prisma.wish.findMany({ select: { name: true } });
    expect(rows).toEqual([{ name: "Camisa" }]);
  });
});

describe("RLS dos desejos do casal", () => {
  let users: TestUsers;
  let coupleId: string;

  beforeAll(async () => {
    users = await createTestUsers();
    await createThirdTestUser();
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
    await createCoupleWishRow(coupleId, { name: "Sofá", amountCents: 100000, createdBy: users.userA });
  });

  it("os dois membros leem", async () => {
    for (const email of [TEST_USERS.a, TEST_USERS.b]) {
      const client = await sessionClientFor(email);
      const { data } = await client.from("couple_wishes").select("name");
      expect(data).toEqual([{ name: "Sofá" }]);
    }
  });

  it("quem não é do casal não lê", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    const { data } = await client.from("couple_wishes").select("name");
    expect(data).toEqual([]);
  });

  it("depois de desfeito (sem membros), ninguém lê", async () => {
    await prisma.coupleMember.deleteMany({ where: { coupleId } });
    await prisma.couple.update({ where: { id: coupleId }, data: { dissolvedAt: new Date() } });
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("couple_wishes").select("name");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const insert = await client
      .from("couple_wishes")
      .insert({ couple_id: coupleId, name: "Invasor", amount: 1 });
    expect(insert.error).not.toBeNull();

    await client.from("couple_wishes").update({ name: "Mudou" }).eq("couple_id", coupleId);
    await client.from("couple_wishes").delete().eq("couple_id", coupleId);
    const rows = await prisma.coupleWish.findMany({ select: { name: true } });
    expect(rows).toEqual([{ name: "Sofá" }]);
  });
});
