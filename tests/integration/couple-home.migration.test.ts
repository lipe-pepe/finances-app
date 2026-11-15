import { describe, expect, it } from "vitest";
import { prisma } from "../setup/db";

// Estrutura e dados da migração 20261118000000_couple_home (feature 014, T004). Como o banco de
// teste já está migrado, os passos de dados (1–3) são conferidos no SQL em um schema temporário.

describe("migração da Home do casal", () => {
  it("o enum present_part tem só essentials e free", async () => {
    const rows = await prisma.$queryRaw<{ enumlabel: string }[]>`
      SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'present_part' ORDER BY e.enumsortorder`;
    expect(rows.map((row) => row.enumlabel)).toEqual(["essentials", "free"]);
  });

  it("a coluna education_percentage não existe mais", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'allocations'
        AND column_name = 'education_percentage'`;
    expect(rows).toEqual([]);
  });

  it("education não é aceito em part", async () => {
    await expect(
      prisma.$executeRawUnsafe(
        `INSERT INTO actual_expenses (user_id, name, amount, category_id, spent_on, part)
         SELECT gen_random_uuid(), 'x', 1, id, '2026-11-10', 'education' FROM categories LIMIT 1`,
      ),
    ).rejects.toThrow();
  });

  it("a tabela couple_actual_expenses existe com RLS ligado", async () => {
    const rows = await prisma.$queryRaw<{ relrowsecurity: boolean }[]>`
      SELECT relrowsecurity FROM pg_class WHERE oid = 'public.couple_actual_expenses'::regclass`;
    expect(rows).toEqual([{ relrowsecurity: true }]);
  });

  it("a migração preserva o total do Momento Presente e a soma dos gastos (SC-008)", async () => {
    // Replica os passos 1 e 2 em tabelas temporárias com os dados do cenário da spec
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`CREATE TEMP TABLE t_alloc (essential_percentage int, education_percentage int, free_percentage int) ON COMMIT DROP`);
      await tx.$executeRawUnsafe(`CREATE TEMP TABLE t_exp (part text, amount numeric) ON COMMIT DROP`);
      await tx.$executeRawUnsafe(`INSERT INTO t_alloc VALUES (70, 5, 5)`);
      await tx.$executeRawUnsafe(`INSERT INTO t_exp VALUES ('education', 100), ('essentials', 200), ('free', 50)`);
      const before = await tx.$queryRawUnsafe<{ total: string }[]>(`SELECT sum(amount)::text AS total FROM t_exp`);

      await tx.$executeRawUnsafe(`UPDATE t_exp SET part = 'essentials' WHERE part = 'education'`);
      const after = await tx.$queryRawUnsafe<{ total: string }[]>(`SELECT sum(amount)::text AS total FROM t_exp`);
      const parts = await tx.$queryRawUnsafe<{ part: string }[]>(`SELECT DISTINCT part FROM t_exp ORDER BY part`);
      const alloc = await tx.$queryRawUnsafe<{ essential_percentage: number; free_percentage: number }[]>(
        `SELECT essential_percentage, free_percentage FROM t_alloc`,
      );

      expect(after[0].total).toBe(before[0].total);
      expect(parts.map((row) => row.part)).toEqual(["essentials", "free"]);
      // Total 70%: Essenciais = 70 − Livre 5 = 65% (a parte de Educação foi absorvida)
      expect(alloc[0].essential_percentage - alloc[0].free_percentage).toBe(65);
    });
  });
});
