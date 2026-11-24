import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { COUPLE_PLANNING_PATH, COUPLE_PLANNING_STEP_PATHS } from "@/lib/app-routes";
import { splitCouplePlanning } from "@/lib/couple-split";

// Teste unitário rastreável à spec specs/012-couple-new-planning/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");
const schema = read("prisma/schema.prisma");
const migration = read("prisma/migrations/20261116000000_couple_plannings/migration.sql");
const DICTIONARIES = { "pt-BR": ptBR, "en-US": enUS } as const;

function lookup(dictionary: object, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], dictionary);
}

/** Todas as chaves (folhas) de um objeto, no formato "a.b.c". */
function leafKeys(node: object, prefix = ""): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : leafKeys(value as object, `${prefix}${key}.`),
  );
}

describe("Spec 012 — banco e acesso (FR-016a, FR-016b, FR-018, FR-032)", () => {
  it("a migração cria as três tabelas do casal com RLS só de leitura para os membros", () => {
    for (const table of ["couple_plannings", "couple_expenses", "couple_goals"]) {
      expect(migration, table).toMatch(new RegExp(`CREATE TABLE "${table}"`));
      expect(migration, table).toMatch(new RegExp(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`));
      expect(migration, table).toMatch(new RegExp(`CREATE POLICY "${table}_select_member"`));
      // Só o servidor grava: nenhuma política de escrita nas tabelas novas
      expect(migration).not.toMatch(new RegExp(`CREATE POLICY "${table}_(insert|update|delete)`));
    }
  });

  it("FR-016a: o parceiro lê e altera as rendas do outro (4 políticas em incomes)", () => {
    for (const action of ["select", "insert", "update", "delete"]) {
      expect(migration).toMatch(new RegExp(`CREATE POLICY "incomes_${action}_partner" ON "incomes"`));
    }
    // A escrita só vale no mês atual
    expect(migration).toMatch(/current_planning_month\(\)/);
  });

  it("FR-032: nenhuma política de parceiro em allocations, expenses, goals ou actual_expenses", () => {
    for (const table of ["allocations", "expenses", "goals", "actual_expenses"]) {
      expect(migration, table).not.toMatch(new RegExp(`ON "${table}"`));
    }
  });

  it("FR-018: o grupo de gasto do casal só tem essenciais e livres (sem Educação)", () => {
    expect(migration).toMatch(/CREATE TYPE "couple_expense_group" AS ENUM \('essentials', 'free'\)/);
    const block = schema.slice(schema.indexOf("enum CoupleExpenseGroup {"));
    const body = block.slice(0, block.indexOf("}"));
    expect(body).toMatch(/essentials/);
    expect(body).toMatch(/free/);
    expect(body).not.toMatch(/education/);
  });

  it("FR-016b: gastos e metas do casal têm tabelas próprias, separadas do Planejamento individual", () => {
    expect(schema).toMatch(/model CoupleExpense \{[\s\S]*?@@map\("couple_expenses"\)/);
    expect(schema).toMatch(/model CoupleGoal \{[\s\S]*?@@map\("couple_goals"\)/);
    expect(schema).toMatch(/@@unique\(\[coupleId, month\]\)/);
  });
});

describe("Spec 012 — rotas do fluxo (FR-004, FR-025)", () => {
  it("existem a entrada e as três etapas", () => {
    expect(COUPLE_PLANNING_PATH).toBe("/couple-planning");
    expect(Object.values(COUPLE_PLANNING_STEP_PATHS)).toEqual([
      "/couple-planning/income",
      "/couple-planning/expenses",
      "/couple-planning/review",
    ]);
    for (const page of ["page.tsx", "income/page.tsx", "expenses/page.tsx", "review/page.tsx", "layout.tsx"]) {
      expect(existsSync(resolve(ROOT, `src/app/[lang]/couple-planning/${page}`)), page).toBe(true);
    }
  });

  it("FR-006/FR-016: as Server Actions das três etapas existem", () => {
    const actions = read("src/features/couple-planning/actions.ts");
    for (const name of ["saveCoupleIncomes", "saveCouplePlannedExpenses", "confirmCouplePlanning"]) {
      expect(actions).toMatch(new RegExp(`export async function ${name}\\(`));
    }
  });
});

describe("Spec 012 — textos (feature 008)", () => {
  it("as chaves couplePlanning.* e couple.planning.* existem nos dois idiomas, com as mesmas chaves", () => {
    expect(leafKeys(ptBR.couplePlanning).sort()).toEqual(leafKeys(enUS.couplePlanning).sort());
    expect(leafKeys(ptBR.couple.planning).sort()).toEqual(["access", "plan", "prompt"]);
    expect(leafKeys(enUS.couple.planning).sort()).toEqual(["access", "plan", "prompt"]);
    for (const dictionary of Object.values(DICTIONARIES)) {
      for (const key of ["steps.label", "errors.incomeRequired", "errors.monthChanged", "unsaved.leave"]) {
        expect(lookup(dictionary.couplePlanning, key), key).toEqual(expect.any(String));
      }
    }
  });

  it("FR-002/FR-004/FR-015/FR-026: textos-chave do design em português", () => {
    expect(ptBR.couple.planning.prompt).toBe("Faça o planejamento de {month}");
    expect(ptBR.couple.planning.plan).toBe("Planejar");
    expect(ptBR.couple.planning.access).toBe("Acessar planejamento");
    expect(ptBR.couplePlanning.title).toBe("Planejamento de {month}");
    expect(ptBR.couplePlanning.actions.copyPrevious).toBe("Copiar dados anteriores");
    expect(ptBR.couplePlanning.income.coupleTotal).toBe("Renda total do casal");
    expect(ptBR.couplePlanning.review.overTitle).toBe("Planejado acima da renda");
    expect(ptBR.couplePlanning.copy.empty).toBe("Não há dados de {month} para copiar.");
  });
});

describe("Spec 012 — divisão proporcional (FR-022, SC-005)", () => {
  it("o exemplo do design: 60% / 40%, partes e restantes em centavos", () => {
    const split = splitCouplePlanning({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      plannedCents: 1_082_000,
    });
    expect(split.first).toEqual({ percent: 60, shareCents: 649_200, remainingCents: 250_800 });
    expect(split.second).toEqual({ percent: 40, shareCents: 432_800, remainingCents: 167_200 });
  });
});
