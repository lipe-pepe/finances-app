import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_PASSWORD,
  TEST_USERS,
  createIncomeRow,
  createTestUsers,
  prisma,
  resetDatabase,
  type TestUsers,
} from "../setup/db";
import { getCurrentPlanningMonth } from "@/lib/planning-month";

// RLS do planejamento por mês (feature 010, FR-009, FR-015): pela API do Supabase, com a sessão do
// usuário, meses fechados não aceitam escrita. Usa o relógio real do banco (current_planning_month).

const CLOSED_MONTH = "2000-01-01";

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

describe("RLS do planejamento por mês", () => {
  let users: TestUsers;
  const currentMonth = getCurrentPlanningMonth(new Date());

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("aceita ganho no mês atual e recusa em mês fechado", async () => {
    const client = await sessionClientFor(TEST_USERS.a);
    const accepted = await client
      .from("incomes")
      .insert({ user_id: users.userA, month: currentMonth, name: "Atual", amount: 10 });
    expect(accepted.error).toBeNull();

    const refused = await client
      .from("incomes")
      .insert({ user_id: users.userA, month: CLOSED_MONTH, name: "Antigo", amount: 10 });
    expect(refused.error).not.toBeNull();
    expect(await prisma.income.count({ where: { name: "Antigo" } })).toBe(0);
  });

  it("não altera nem apaga linha de mês fechado", async () => {
    const { id } = await createIncomeRow(users.userA, {
      name: "Fechado",
      amountCents: 100,
      month: CLOSED_MONTH,
    });
    const client = await sessionClientFor(TEST_USERS.a);
    await client.from("incomes").update({ name: "Alterado" }).eq("id", id);
    await client.from("incomes").delete().eq("id", id);
    expect(await prisma.income.findUniqueOrThrow({ where: { id } })).toMatchObject({
      name: "Fechado",
    });
  });

  it("não move uma linha do mês atual para um mês fechado", async () => {
    const { id } = await createIncomeRow(users.userA, {
      name: "Atual",
      amountCents: 100,
      month: currentMonth,
    });
    const client = await sessionClientFor(TEST_USERS.a);
    const result = await client.from("incomes").update({ month: CLOSED_MONTH }).eq("id", id);
    expect(result.error).not.toBeNull();
  });

  it("usuário A não altera planejamento de B em nenhum mês (caso 8)", async () => {
    const { id } = await createIncomeRow(users.userB, {
      name: "De B",
      amountCents: 100,
      month: currentMonth,
    });
    const client = await sessionClientFor(TEST_USERS.a);
    await client.from("incomes").update({ name: "Invadido" }).eq("id", id);
    expect(await prisma.income.findUniqueOrThrow({ where: { id } })).toMatchObject({ name: "De B" });
    const { data } = await client.from("incomes").select("id").eq("id", id);
    expect(data).toEqual([]);
  });
});
