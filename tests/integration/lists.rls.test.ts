import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleListItemRow,
  createCoupleWithInvite,
  createTestUsers,
  createThirdTestUser,
  createListItemRow,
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
    await createListItemRow(users.userA, { name: "Camisa", amountCents: 12000 });
  });

  it("o dono lê os próprios desejos", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("list_items").select("name");
    expect(data).toEqual([{ name: "Camisa" }]);
  });

  it("outro usuário não lê", async () => {
    const client = await sessionClientFor(TEST_USERS.b);
    const { data } = await client.from("list_items").select("name");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const insert = await client
      .from("list_items")
      .insert({ user_id: users.userA, name: "Invasor", amount: 1 });
    expect(insert.error).not.toBeNull();

    // Sem política de escrita, update e delete não alteram nenhuma linha
    await client.from("list_items").update({ name: "Mudou" }).eq("user_id", users.userA);
    await client.from("list_items").delete().eq("user_id", users.userA);
    const rows = await prisma.listItem.findMany({ select: { name: true } });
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
    await createCoupleListItemRow(coupleId, { name: "Sofá", amountCents: 100000, createdBy: users.userA });
  });

  it("os dois membros leem", async () => {
    for (const email of [TEST_USERS.a, TEST_USERS.b]) {
      const client = await sessionClientFor(email);
      const { data } = await client.from("couple_list_items").select("name");
      expect(data).toEqual([{ name: "Sofá" }]);
    }
  });

  it("pendências e metas do casal seguem a mesma política (feature 023)", async () => {
    await createCoupleListItemRow(coupleId, { kind: "pending", name: "Carro", amountCents: 1000 });
    await createCoupleListItemRow(coupleId, { kind: "goal", name: "Apê", amountCents: 1000 });
    const partner = await sessionClientFor(TEST_USERS.b);
    expect((await partner.from("couple_list_items").select("name")).data).toHaveLength(3);
    const outsider = await sessionClientFor(TEST_USERS.c);
    expect((await outsider.from("couple_list_items").select("name")).data).toEqual([]);
  });

  it("quem não é do casal não lê", async () => {
    const client = await sessionClientFor(TEST_USERS.c);
    const { data } = await client.from("couple_list_items").select("name");
    expect(data).toEqual([]);
  });

  it("depois de desfeito (sem membros), ninguém lê", async () => {
    await prisma.coupleMember.deleteMany({ where: { coupleId } });
    await prisma.couple.update({ where: { id: coupleId }, data: { dissolvedAt: new Date() } });
    const client = await sessionClientFor(TEST_USERS.a);
    const { data } = await client.from("couple_list_items").select("name");
    expect(data).toEqual([]);
  });

  it("o cliente autenticado não insere, altera nem apaga", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const insert = await client
      .from("couple_list_items")
      .insert({ couple_id: coupleId, name: "Invasor", amount: 1 });
    expect(insert.error).not.toBeNull();

    await client.from("couple_list_items").update({ name: "Mudou" }).eq("couple_id", coupleId);
    await client.from("couple_list_items").delete().eq("couple_id", coupleId);
    const rows = await prisma.coupleListItem.findMany({ select: { name: true } });
    expect(rows).toEqual([{ name: "Sofá" }]);
  });
});
