import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";

// Categorias novas (feature 024, FR-024): a migração só de dados é idempotente.

const NAMES = ["Pets", "Trabalho", "Compras"];
const migration = readFileSync(
  resolve(__dirname, "../../prisma/migrations/20261208000000_new_categories/migration.sql"),
  "utf8",
);
const insert = migration.slice(migration.indexOf("INSERT INTO"));

describe("migração das categorias novas", () => {
  it("as três existem uma única vez, mesmo repetindo o INSERT", async () => {
    await prisma.$executeRawUnsafe(insert);
    await prisma.$executeRawUnsafe(insert);
    const rows = await prisma.category.findMany({ where: { name: { in: NAMES } } });
    expect(rows.map((row) => row.name).sort()).toEqual([...NAMES].sort());
  });
});
