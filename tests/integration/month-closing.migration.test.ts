import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createCoupleRows, createTestUsers, prisma, resetDatabase, type TestUsers } from "../setup/db";

// Estrutura da migração 20261219000000_month_closing (feature 025, T004).

describe("migração do Fechamento do mês", () => {
  let users: TestUsers;

  beforeAll(async () => {
    users = await createTestUsers();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("as tabelas novas existem com RLS ligado", async () => {
    const rows = await prisma.$queryRaw<{ relname: string; relrowsecurity: boolean }[]>`
      SELECT relname, relrowsecurity FROM pg_class
      WHERE relname IN ('couple_settlements', 'closing_dismissals') ORDER BY relname`;
    expect(rows).toEqual([
      { relname: "closing_dismissals", relrowsecurity: true },
      { relname: "couple_settlements", relrowsecurity: true },
    ]);
  });

  it("o enum closing_view tem as duas abas", async () => {
    const rows = await prisma.$queryRaw<{ enumlabel: string }[]>`
      SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'closing_view' ORDER BY e.enumsortorder`;
    expect(rows.map((row) => row.enumlabel)).toEqual(["individual", "couple"]);
  });

  it("as chaves primárias são (couple_id, month) e (user_id, month, view)", async () => {
    const rows = await prisma.$queryRaw<{ table_name: string; columns: string[] }[]>`
      SELECT c.conrelid::regclass::text AS table_name,
        array_agg(a.attname::text ORDER BY k.ord) AS columns
      FROM pg_constraint c
      CROSS JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord)
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
      WHERE c.contype = 'p' AND c.conrelid::regclass::text IN ('couple_settlements', 'closing_dismissals')
      GROUP BY c.conrelid, c.conname ORDER BY 1`;
    expect(rows).toEqual([
      { table_name: "closing_dismissals", columns: ["user_id", "month", "view"] },
      { table_name: "couple_settlements", columns: ["couple_id", "month"] },
    ]);
  });

  it("a linha de acerto cai junto com o casal e a dispensa com o usuário (ON DELETE CASCADE)", async () => {
    const { coupleId } = await createCoupleRows(users.userA, users.userB);
    const month = new Date("2026-11-01");
    await prisma.coupleSettlement.create({ data: { coupleId, month } });
    await prisma.closingDismissal.create({ data: { userId: users.userA, month, view: "couple" } });

    await prisma.coupleMember.deleteMany();
    await prisma.couple.delete({ where: { id: coupleId } });
    expect(await prisma.coupleSettlement.count()).toBe(0);

    // Um usuário que não existe no Auth não pode ter dispensa (FK para auth.users)
    await expect(
      prisma.closingDismissal.create({
        data: { userId: "00000000-0000-4000-8000-000000000000", month, view: "individual" },
      }),
    ).rejects.toThrow();
  });
});
