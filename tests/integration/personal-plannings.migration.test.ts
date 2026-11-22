import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TEST_MONTH, createIncomeRow, createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Migração 20261122000000_personal_plannings (feature 015, T004): estrutura e backfill.
// O backfill roda na migração, antes de qualquer teste; por isso o passo 4 do SQL é repetido aqui
// sobre dados semeados (a mesma instrução INSERT ... SELECT DISTINCT da migração).

describe("migração do planejamento individual confirmado", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("usa (user_id, month) como chave", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT a.attname AS column_name
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indrelid = 'public.personal_plannings'::regclass AND i.indisprimary
      ORDER BY a.attname`;
    expect(rows.map((row) => row.column_name)).toEqual(["month", "user_id"]);
  });

  it("o backfill cria uma linha confirmada por (usuário, mês) com ganho e nenhuma para quem não tem", async () => {
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000, month: TEST_MONTH, planned: false });
    await createIncomeRow(users.userA, { name: "Extra", amountCents: 500, month: TEST_MONTH, planned: false });
    await createIncomeRow(users.userA, { name: "Salário", amountCents: 1000, month: "2026-10-01", planned: false });
    // userB não tem ganho nenhum.

    await prisma.$executeRaw`
      INSERT INTO "personal_plannings" ("user_id", "month", "income_saved_at", "expenses_saved_at", "confirmed_at", "updated_at")
      SELECT DISTINCT "user_id", "month", now(), now(), now(), now() FROM "incomes"`;

    const rows = await prisma.personalPlanning.findMany({ orderBy: [{ userId: "asc" }, { month: "asc" }] });
    // (a) uma linha por mês com ganho, mesmo com dois ganhos no mesmo mês
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.userId === users.userA)).toBe(true);
    // (b) nenhuma linha para quem não tem ganho
    expect(rows.some((row) => row.userId === users.userB)).toBe(false);
    // (c) todos os meses com ganho saem confirmados e com os dois carimbos de etapa
    for (const row of rows) {
      expect(row.confirmedAt).not.toBeNull();
      expect(row.incomeSavedAt).not.toBeNull();
      expect(row.expensesSavedAt).not.toBeNull();
    }
  });
});
