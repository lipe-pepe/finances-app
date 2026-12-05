import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { HOME_PATH, HOME_ROUTE } from "@/lib/app-routes";
import { resolveAuthRedirect } from "@/lib/auth-redirect";
import { isClosedMonth, listMonthsDescending } from "@/lib/planning-month";

// Teste unitário rastreável à spec specs/009-home-dashboard/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");

describe("Spec 009 — US1: a Home é a página inicial", () => {
  it("FR-001: endereço inicial é a Home e o login leva a ele", () => {
    expect(HOME_PATH).toBe("/");
    expect(HOME_ROUTE).toBe("/[lang]");
    expect(resolveAuthRedirect("/", true)).toBeNull();
    expect(resolveAuthRedirect("/login", true)).toBe("/");
    expect(resolveAuthRedirect("/", false)).toBe("/login");
  });

  it("FR-009/FR-013: a Home usa o painel do Controle, sem lista nem filtro de categoria", () => {
    const home = read("src/features/home/components/home-view.tsx");
    expect(home).toContain("MonthOverview");
    expect(home).not.toContain("ActualExpenseList");
    expect(home).not.toContain("CategorySelect");
    expect(read("src/features/control/components/control-dashboard.tsx")).toContain("MonthOverview");
  });
});

describe("Spec 009 — US2: registrar pela Home", () => {
  it("FR-015: o formulário escolhe a Parte num select, compartilhado com o Controle", () => {
    const form = read("src/features/control/components/actual-expense-form.tsx");
    expect(form).toContain("PartSelect");
    expect(form).not.toContain("PartPicker");
    expect(read("src/features/home/components/home-view.tsx")).toContain("ActualExpenseForm");
  });
});

describe("Spec 009 — US3: meses anteriores", () => {
  it("FR-007: lista do primeiro mês planejado até o atual, inclusive meses pulados", () => {
    expect(listMonthsDescending("2026-09-01", "2026-11-01")).toEqual([
      "2026-11-01",
      "2026-10-01",
      "2026-09-01",
    ]);
  });

  it("FR-008/FR-018: mês anterior é fechado e tem selo e aviso nos dois idiomas", () => {
    expect(isClosedMonth("2026-10-01", "2026-11-01")).toBe(true);
    expect(ptBR.home.closedBadge).toBe("FECHADO");
    expect(enUS.home.closedBadge).toBe("CLOSED");
    expect(ptBR.home.closedNotice).toBe(
      "Este mês está fechado. Os gastos são registrados só no mês atual.",
    );
  });
});

describe("Spec 009 — US4: mês sem planejamento", () => {
  it("FR-019/FR-019a: convite no mês atual e aviso no mês fechado pulado", () => {
    expect(ptBR.planning.planMonth).toBe("Faça o planejamento de {month}");
    expect(ptBR.home.planButton).toBe("Planejar");
    expect(ptBR.home.notPlanned).toBe("Este mês não foi planejado.");
    expect(enUS.home.notPlanned).toBe("This month was not planned.");
  });
});

describe("Spec 009 — US5/US6: navegação e abas", () => {
  it("FR-002: o cabeçalho não tem mais os links de Planejamento e Controle por seção", () => {
    // A feature 021 trouxe uma <nav> com "Planejamento" (a Home) e "Lista de Desejos"; os links
    // diretos para /planning e /control continuam fora do cabeçalho
    const header = read("src/features/planning/components/app-header.tsx");
    expect(header).not.toContain("PLANNING_PATH");
    expect(header).not.toContain("CONTROL_PATH");
    expect(header).toContain("HOME_PATH");
  });

  it("FR-004/FR-005: atalhos e abas nos dois idiomas", () => {
    expect(ptBR.home.shortcuts).toEqual({
      planning: "Acessar planejamento",
      control: "Ver controle completo",
    });
    expect(ptBR.home.tabs).toEqual({ couple: "Casal", individual: "Individual" });
    expect(enUS.home.tabs.couple).toBe("Couple");
  });
});
