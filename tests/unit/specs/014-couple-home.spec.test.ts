import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { getCoupleLimits, getOverLimitAlerts } from "@/lib/couple-limits";
import { PRESENT_PARTS, splitFromThumbs, thumbsFromSplit, toPartPercentages } from "@/lib/present-parts";
import { buildCumulativeSeriesByKey } from "@/lib/spending-series";
import { presentPartSchema } from "@/lib/validation";

// Teste unitário rastreável à spec specs/014-couple-home/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");

describe("Spec 014 — limites do casal (US1, US2)", () => {
  it("FR-005, SC-002: o limite é proporcional à renda e as partes somam Juntos (exemplo 9.000/6.000)", () => {
    const limits = getCoupleLimits({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      plannedCents: 1_000_000,
    });
    expect(limits.togetherLimitCents).toBe(1_000_000);
    expect([limits.first.percent, limits.second.percent]).toEqual([60, 40]);
    expect(limits.first.limitCents + limits.second.limitCents).toBe(limits.togetherLimitCents);
  });

  it("FR-005: as metas não entram no limite (a função só recebe os gastos planejados)", () => {
    const query = read("src/features/couple-home/queries.ts");
    // A soma do planejado vem de `expenses`; `goals` nem é lido
    expect(query).toContain("expenses: { select: { amount: true } }");
    expect(query).not.toMatch(/goals/);
  });

  it("casos de borda: rendas somando zero dividem 50/50 e o centavo sobra no segundo", () => {
    const limits = getCoupleLimits({ first: { incomeCents: 0 }, second: { incomeCents: 0 }, plannedCents: 1001 });
    expect([limits.first.percent, limits.second.percent]).toEqual([50, 50]);
    expect([limits.first.limitCents, limits.second.limitCents]).toEqual([500, 501]);
  });

  it("FR-006, SC-003: só quem gastou mais que o próprio limite recebe aviso, com o excesso", () => {
    const people = [
      { userId: "a", limitCents: 600_000 },
      { userId: "b", limitCents: 400_000 },
    ];
    expect(getOverLimitAlerts(people, { a: 600_000, b: 455_000 })).toEqual([
      { person: people[1], excessCents: 55_000 },
    ]);
  });

  it("FR-009: as séries acumuladas terminam no mesmo dia para todas as pessoas", () => {
    const series = buildCumulativeSeriesByKey(
      [{ key: "a", amountCents: 100, spentOn: "2026-11-02" }],
      ["a", "b"],
      "2026-11-05",
    );
    expect(series.a.filter((point) => point.spentCents !== null)).toHaveLength(5);
    expect(series.b.filter((point) => point.spentCents !== null)).toHaveLength(5);
  });
});

describe("Spec 014 — registrar gasto do casal (US3)", () => {
  it("FR-014: a parte do gasto do casal só aceita Gastos Essenciais e Livre", () => {
    expect(presentPartSchema.safeParse("essentials").success).toBe(true);
    expect(presentPartSchema.safeParse("free").success).toBe(true);
    expect(presentPartSchema.safeParse("education").success).toBe(false);
  });

  it("FR-015, FR-023: a action grava o casal e o autor da sessão, sem aceitar ids do cliente", () => {
    const action = read("src/features/couple-home/actions.ts");
    expect(action).toContain("coupleId: context.coupleId");
    expect(action).toContain("userId,");
    expect(action).not.toMatch(/input\.(userId|coupleId)/);
  });

  it("FR-022 (alterado pela spec 015, FR-023): o gasto do casal revalida o Controle, mas nunca mexe nos gastos individuais", () => {
    const action = read("src/features/couple-home/actions.ts");
    expect(action).toContain("CONTROL_ROUTE");
    expect(action).not.toContain("prisma.actualExpense");
  });

  it("FR-023, SC-006: a tabela nova tem RLS só de leitura para os membros do casal", () => {
    const sql = read("prisma/migrations/20261118000000_couple_home/migration.sql");
    expect(sql).toContain('ALTER TABLE "couple_actual_expenses" ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain("FOR SELECT TO authenticated");
    expect(sql).not.toMatch(/ON "couple_actual_expenses" FOR (INSERT|UPDATE|DELETE)/);
  });
});

describe("Spec 014 — Educação sai do projeto (US6)", () => {
  it("FR-026: o Momento Presente tem só duas partes e o slider tem um ponto", () => {
    expect(PRESENT_PARTS).toEqual(["essentials", "free"]);
    expect(toPartPercentages(70, 5)).toEqual({ essentials: 65, free: 5 });
    expect(thumbsFromSplit({ essentials: 65, free: 5 })).toEqual([65]);
    expect(splitFromThumbs([60], 70)).toEqual({ essentials: 60, free: 10 });
  });

  it("FR-026: o enum do banco e o schema do Prisma não têm mais Educação", () => {
    const schema = read("prisma/schema.prisma");
    const enumBody = schema.slice(schema.indexOf("enum PresentPart {"), schema.indexOf("@@map(\"present_part\")"));
    expect(enumBody).not.toContain("education");
    expect(schema).not.toContain("educationPercentage");
    const sql = read("prisma/migrations/20261118000000_couple_home/migration.sql");
    expect(sql).toContain("SET \"part\" = 'essentials' WHERE \"part\" = 'education'");
    expect(sql).toContain("CREATE TYPE \"present_part\" AS ENUM ('essentials', 'free')");
  });

  it("FR-027, SC-008: a migração move os dados para Essenciais antes de recriar o enum", () => {
    const sql = read("prisma/migrations/20261118000000_couple_home/migration.sql");
    expect(sql.indexOf("WHERE \"part\" = 'education'")).toBeLessThan(sql.indexOf("CREATE TYPE \"present_part\""));
  });

  it("FR-028: a categoria Educação continua (nome e ícone), só a parte saiu", () => {
    expect(ptBR.categories.education).toBe("Educação");
    expect(enUS.categories.education).toBe("Education");
    expect(read("src/components/category-icon.tsx")).toContain("education");
  });
});

describe("Spec 014 — textos (FR-004, i18n)", () => {
  it("os textos novos existem nos dois idiomas", () => {
    expect(ptBR.couple.home.sectionLabel).toBe("Gastos do casal no mês");
    expect(ptBR.couple.home.registerTitle).toBe("Registrar gasto do casal");
    expect(enUS.couple.home.overLimit).toBe("{name} spent {amount} over the plan.");
    expect(Object.keys(enUS.couple.home).sort()).toEqual(Object.keys(ptBR.couple.home).sort());
  });
});
