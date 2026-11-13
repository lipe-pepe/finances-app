import { describe, expect, it } from "vitest";
import { prisma } from "../setup/db";

// Estrutura criada pela migração 20261114000000_monthly_planning (feature 010, T025).

type ColumnInfo = { table_name: string; is_nullable: string; column_default: string | null };

describe("migração do planejamento por mês", () => {
  it("cria a coluna month obrigatória e sem default nas quatro tabelas", async () => {
    const rows = await prisma.$queryRaw<ColumnInfo[]>`
      SELECT table_name, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'month'
        AND table_name IN ('incomes', 'expenses', 'goals', 'allocations')
      ORDER BY table_name`;
    expect(rows).toEqual([
      { table_name: "allocations", is_nullable: "NO", column_default: null },
      { table_name: "expenses", is_nullable: "NO", column_default: null },
      { table_name: "goals", is_nullable: "NO", column_default: null },
      { table_name: "incomes", is_nullable: "NO", column_default: null },
    ]);
  });

  it("usa (user_id, month) como chave da divisão da receita", async () => {
    const rows = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT a.attname AS column_name
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indrelid = 'public.allocations'::regclass AND i.indisprimary
      ORDER BY a.attname`;
    expect(rows.map((row) => row.column_name)).toEqual(["month", "user_id"]);
  });

  it("recusa mês que não seja o dia 1", async () => {
    await expect(
      prisma.$executeRaw`
        INSERT INTO incomes (user_id, month, name, amount)
        VALUES (gen_random_uuid(), '2026-11-15', 'Inválido', 1)`,
    ).rejects.toThrow();
  });
});
