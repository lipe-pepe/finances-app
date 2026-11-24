import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { DEFAULT_ESSENTIAL_PERCENTAGE } from "@/lib/planning";
import {
  formatPlanningMonth,
  getCurrentPlanningMonth,
  isClosedMonth,
  monthInSentence,
  toPlanningMonth,
} from "@/lib/planning-month";

// Teste unitário rastreável à spec specs/010-monthly-planning/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const migration = readFileSync(
  resolve(ROOT, "prisma/migrations/20261114000000_monthly_planning/migration.sql"),
  "utf8",
);
const schema = readFileSync(resolve(ROOT, "prisma/schema.prisma"), "utf8");

describe("Spec 010 — US1: planejar o mês atual", () => {
  it("FR-001: todo o planejamento tem mês, e a divisão é única por usuário e mês", () => {
    for (const model of ["Income", "Expense", "Goal", "Allocation"]) {
      const block = schema.slice(schema.indexOf(`model ${model} {`));
      expect(block.slice(0, block.indexOf("\n}")), model).toMatch(/\bmonth\s+DateTime\s+@db\.Date/);
    }
    expect(schema).toContain("@@id([userId, month])");
  });

  it("FR-002: o mês planejado é o atual, no fuso da aplicação, com nome no idioma", () => {
    expect(getCurrentPlanningMonth(new Date("2026-11-13T15:00:00Z"))).toBe("2026-11-01");
    expect(toPlanningMonth("2026-11-30")).toBe("2026-11-01");
    expect(formatPlanningMonth("2026-11-01", "pt-BR")).toBe("Novembro de 2026");
    expect(formatPlanningMonth("2026-11-01", "en-US")).toBe("November 2026");
  });
});

describe("Spec 010 — US2: mês novo", () => {
  it("FR-005: divisão padrão de um mês novo (50% Momento Presente)", () => {
    expect(DEFAULT_ESSENTIAL_PERCENTAGE).toBe(50);
  });

  it("FR-007: mesma mensagem da Home, sem opção de copiar o mês anterior", () => {
    expect(ptBR.planning.planMonth).toBe("Faça o planejamento de {month}");
    expect(enUS.planning.planMonth).toBe("Plan {month}");
    expect(monthInSentence("2026-12-01", "pt-BR")).toBe("dezembro");
    expect(JSON.stringify(ptBR.planning)).not.toMatch(/copiar/i);
  });
});

describe("Spec 010 — US3: meses fechados", () => {
  it("FR-009: meses anteriores ao atual estão fechados", () => {
    expect(isClosedMonth("2026-10-01", "2026-11-01")).toBe(true);
    expect(isClosedMonth("2026-11-01", "2026-11-01")).toBe(false);
  });

  it("FR-009: o RLS recusa escrita em meses fechados nas quatro tabelas", () => {
    for (const table of ["incomes", "expenses", "goals", "allocations"]) {
      for (const action of ["insert", "update", "delete"]) {
        const policy = new RegExp(
          `CREATE POLICY "${table}_${action}_own"[\\s\\S]*?"month" >= public\\.current_planning_month\\(\\)`,
        );
        expect(migration, `${table}_${action}`).toMatch(policy);
      }
    }
  });
});

describe("Spec 010 — US4: dados existentes", () => {
  it("FR-012: os dados atuais vão para novembro de 2026, sem default permanente", () => {
    expect(migration.match(/DEFAULT '2026-11-01'/g)).toHaveLength(4);
    expect(migration.match(/DROP DEFAULT/g)).toHaveLength(4);
  });

  it("FR-014: a migração não cria planejamento para ninguém", () => {
    expect(migration).not.toMatch(/INSERT INTO/i);
  });
});
