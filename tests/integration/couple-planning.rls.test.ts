import { createClient } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEST_MONTH,
  TEST_PASSWORD,
  TEST_USERS,
  createCoupleWithInvite,
  createCoupleExpenseRow,
  createCoupleGoalRow,
  createCouplePlanningRow,
  createExpenseRow,
  createGoalRow,
  createIncomeRow,
  createActualExpenseRow,
  createTestUsers,
  createThirdTestUser,
  getAnyCategory,
  prisma,
  resetDatabase,
  setAllocation,
  type TestUsers,
} from "../setup/db";

// RLS do planejamento do casal (feature 012, T021): pela API do Supabase, com a sessão de cada
// usuário. O "mês atual" do banco é o relógio real; por isso o mês aberto aqui é calculado.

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

/** Mês atual no fuso da aplicação, como o `public.current_planning_month()` do banco. */
async function currentMonth(): Promise<string> {
  const rows = await prisma.$queryRaw<{ month: string }[]>`
    SELECT to_char(public.current_planning_month(), 'YYYY-MM-DD') AS month
  `;
  return rows[0].month;
}

describe("RLS do planejamento do casal", () => {
  let users: TestUsers;
  let userC: string;
  let coupleId: string;
  let openMonth: string;

  beforeAll(async () => {
    users = await createTestUsers();
    userC = await createThirdTestUser();
    openMonth = await currentMonth();
  });

  beforeEach(async () => {
    await resetDatabase();
    ({ coupleId } = await createCoupleWithInvite(users.userA, users.userB));
  });

  describe("incomes do parceiro", () => {
    it("o parceiro lê as rendas do outro", async () => {
      await createIncomeRow(users.userA, { name: "Salário A", amountCents: 1000, month: openMonth });
      const client = await sessionClientFor(TEST_USERS.b);
      const { data } = await client.from("incomes").select("name").eq("user_id", users.userA);
      expect(data).toEqual([{ name: "Salário A" }]);
    });

    it("o parceiro insere, altera e apaga renda do outro no mês atual", async () => {
      const client = await sessionClientFor(TEST_USERS.b);
      const insert = await client
        .from("incomes")
        .insert({ user_id: users.userA, month: openMonth, name: "Via B", amount: 10 })
        .select("id")
        .single();
      expect(insert.error).toBeNull();

      const update = await client
        .from("incomes")
        .update({ name: "Via B (editado)" })
        .eq("id", insert.data!.id)
        .select("name");
      expect(update.data).toEqual([{ name: "Via B (editado)" }]);

      const del = await client.from("incomes").delete().eq("id", insert.data!.id).select("id");
      expect(del.data).toHaveLength(1);
    });

    it("não altera nem insere em mês fechado", async () => {
      const closed = await createIncomeRow(users.userA, {
        name: "Antiga",
        amountCents: 1000,
        month: "2020-01-01",
      });
      const client = await sessionClientFor(TEST_USERS.b);
      const update = await client.from("incomes").update({ name: "X" }).eq("id", closed.id).select("id");
      expect(update.data).toEqual([]);
      const del = await client.from("incomes").delete().eq("id", closed.id).select("id");
      expect(del.data).toEqual([]);
      const insert = await client
        .from("incomes")
        .insert({ user_id: users.userA, month: "2020-01-01", name: "Nova", amount: 10 });
      expect(insert.error).not.toBeNull();
    });

    it("um terceiro usuário não lê nem altera as rendas do casal", async () => {
      const income = await createIncomeRow(users.userA, { name: "Salário A", amountCents: 1000, month: openMonth });
      const client = await sessionClientFor(TEST_USERS.c);
      expect((await client.from("incomes").select("id").eq("user_id", users.userA)).data).toEqual([]);
      expect((await client.from("incomes").update({ name: "X" }).eq("id", income.id).select("id")).data).toEqual([]);
      const insert = await client
        .from("incomes")
        .insert({ user_id: users.userA, month: openMonth, name: "Intruso", amount: 10 });
      expect(insert.error).not.toBeNull();
      expect(userC).toBeTruthy();
    });
  });

  describe("o parceiro não vê o resto do Planejamento individual (FR-032)", () => {
    it("allocations, expenses, goals e actual_expenses do outro continuam invisíveis", async () => {
      const category = await getAnyCategory();
      await setAllocation(users.userA, { essentialPercentage: 40, month: openMonth });
      await createExpenseRow(users.userA, { name: "Gasto", amountCents: 100, categoryId: category.id, month: openMonth });
      await createGoalRow(users.userA, { name: "Meta", amountCents: 100, month: openMonth });
      await createActualExpenseRow(users.userA, {
        name: "Real",
        amountCents: 100,
        categoryId: category.id,
        spentOn: openMonth,
      });
      const client = await sessionClientFor(TEST_USERS.b);
      for (const table of ["allocations", "expenses", "goals", "actual_expenses"]) {
        const { data } = await client.from(table).select("user_id").eq("user_id", users.userA);
        expect(data, table).toEqual([]);
      }
    });
  });

  describe("tabelas do casal", () => {
    it("só os membros leem couple_plannings, couple_expenses e couple_goals", async () => {
      const category = await getAnyCategory();
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH, { incomeSaved: true });
      await createCoupleExpenseRow(planning.id, { name: "Aluguel", amountCents: 100, categoryId: category.id });
      await createCoupleGoalRow(planning.id, { name: "Viagem", amountCents: 100 });

      for (const email of [TEST_USERS.a, TEST_USERS.b]) {
        const client = await sessionClientFor(email);
        expect((await client.from("couple_plannings").select("id")).data).toHaveLength(1);
        expect((await client.from("couple_expenses").select("id")).data).toHaveLength(1);
        expect((await client.from("couple_goals").select("id")).data).toHaveLength(1);
      }

      const outsider = await sessionClientFor(TEST_USERS.c);
      expect((await outsider.from("couple_plannings").select("id")).data).toEqual([]);
      expect((await outsider.from("couple_expenses").select("id")).data).toEqual([]);
      expect((await outsider.from("couple_goals").select("id")).data).toEqual([]);
    });

    it("ninguém grava nessas tabelas pela API", async () => {
      const category = await getAnyCategory();
      const planning = await createCouplePlanningRow(coupleId, TEST_MONTH);
      const client = await sessionClientFor(TEST_USERS.a);
      expect(
        (await client.from("couple_plannings").insert({ couple_id: coupleId, month: "2026-12-01" })).error,
      ).not.toBeNull();
      expect(
        (
          await client.from("couple_expenses").insert({
            couple_planning_id: planning.id,
            group: "free",
            name: "X",
            amount: 1,
            category_id: category.id,
            position: 0,
          })
        ).error,
      ).not.toBeNull();
      expect(
        (await client.from("couple_goals").insert({ couple_planning_id: planning.id, name: "X", amount: 1, position: 0 }))
          .error,
      ).not.toBeNull();
      const update = await client.from("couple_plannings").update({ confirmed_at: new Date().toISOString() }).eq("id", planning.id).select("id");
      expect(update.data).toEqual([]);
    });
  });
});
