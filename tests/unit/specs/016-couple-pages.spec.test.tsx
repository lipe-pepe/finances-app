import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/control/actions", () => ({
  createActualExpense: vi.fn(),
  updateActualExpense: vi.fn(),
  deleteActualExpense: vi.fn(),
}));
vi.mock("@/features/couple-home/actions", () => ({
  createCoupleActualExpense: vi.fn(),
  updateCoupleActualExpense: vi.fn(),
  deleteCoupleActualExpense: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { HomeShortcuts } from "@/features/home/components/home-shortcuts";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import {
  filterByPayer,
  getCouplePartPercentages,
  parsePayer,
  type CoupleControlExpense,
  type CoupleControlPerson,
} from "@/lib/couple-control";
import { parseCouplePlanTab } from "@/lib/couple-plan-tab";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";
import { resolveServer } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/016-couple-pages/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PEOPLE: CoupleControlPerson[] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];
const CATEGORIES = [{ id: "c1", name: "Alimentação" }];
const BY_BRUNO: CoupleControlExpense = {
  id: "e1",
  name: "Cinema",
  amountCents: 3000,
  categoryId: "c1",
  categoryName: "Alimentação",
  spentOn: "2026-11-05",
  part: "free",
  source: "couple",
  paidByUserId: BRUNO,
};

describe("Spec 016 — Planejamento do casal abre com qualquer ?tab= (US1)", () => {
  it("FR-001: o parser fica num módulo comum, sem a diretiva use client", () => {
    expect(read("src/lib/couple-plan-tab.ts")).not.toMatch(/^["']use client["']/m);
  });

  it("FR-001: só ?tab=future abre o Momento Futuro; ausente, inválido ou repetido abre o Presente", () => {
    expect(parseCouplePlanTab("future")).toBe("future");
    expect(parseCouplePlanTab(undefined)).toBe("present");
    expect(parseCouplePlanTab("present")).toBe("present");
    expect(parseCouplePlanTab("xyz")).toBe("present");
    expect(parseCouplePlanTab(["future", "present"])).toBe("present");
  });
});

describe("Spec 016 — Controle do casal: limites, quem pagou e filtro (US2)", () => {
  it("FR-009: as porcentagens das partes são sobre o limite do casal e somam 100", () => {
    expect(getCouplePartPercentages({ essentials: 6000, free: 4000 })).toEqual({ essentials: 60, free: 40 });
    expect(getCouplePartPercentages({ essentials: 1, free: 2 })).toEqual({ essentials: 33, free: 67 });
    expect(getCouplePartPercentages({ essentials: 0, free: 0 })).toEqual({ essentials: 0, free: 0 });
  });

  it("FR-010a: o filtro por quem pagou aceita Todos e os dois membros", () => {
    const items = [BY_BRUNO, { ...BY_BRUNO, id: "e2", paidByUserId: ANA }];
    expect(filterByPayer(items, null)).toHaveLength(2);
    expect(filterByPayer(items, BRUNO).map((item) => item.id)).toEqual(["e1"]);
    expect(parsePayer("qualquer", PEOPLE)).toBeNull();
    expect(parsePayer(ANA, PEOPLE)).toBe(ANA);
  });

  it("FR-010: cada gasto mostra quem pagou com o primeiro nome e a cor, nunca só a cor", () => {
    render(
      <ActualExpenseList actualExpenses={[BY_BRUNO]} categories={CATEGORIES} couple={{ people: PEOPLE }} />,
    );
    const label = screen.getByText("Pago por Bruno");
    expect(label.parentElement?.querySelector("[aria-hidden='true']")).toHaveClass(USER_COLOR_BG_CLASSES.green);
  });

  it("FR-005/FR-006: a página protege pelo casal e mostra o convite sem planejamento confirmado", () => {
    const page = read("src/app/[lang]/control/page.tsx");
    expect(page).toContain("getCoupleControlData(userId, today)");
    // Desde a feature 024, o Controle do casal é uma aba de /control, sem redirecionar
    expect(page).toContain("NoPartnerCard");
    expect(page).toContain("UnplannedMonthCard");
  });

  it("FR-008: a query lê só os gastos do casal do usuário, nunca os individuais", () => {
    const query = read("src/features/couple-control/queries.ts");
    expect(query).toContain("getCoupleContext(userId)");
    expect(query).toContain("prisma.coupleActualExpense.findMany");
    expect(query).not.toContain("prisma.actualExpense");
  });
});

describe("Spec 016 — editar e apagar gastos do casal (US3)", () => {
  const actions = read("src/features/couple-home/actions.ts");

  it("FR-013: a edição filtra por id e coupleId da sessão e nunca altera quem pagou", () => {
    const update = actions.slice(actions.indexOf("export async function updateCoupleActualExpense"));
    // Desde a feature 025 o filtro também protege o mês fechado (spentOn no mês corrente)
    expect(update).toContain("where: { id, coupleId: context.coupleId, spentOn:");
    expect(update).toContain("data: { name, amount, categoryId, spentOn, part }");
    expect(update.slice(0, update.indexOf("export async function deleteCoupleActualExpense"))).not.toMatch(
      /data:[^}]*userId/,
    );
  });

  it("FR-012/FR-016: a exclusão filtra por id e coupleId da sessão, sem depender do autor", () => {
    const remove = actions.slice(actions.indexOf("export async function deleteCoupleActualExpense"));
    expect(remove).toContain("where: { id, coupleId: context.coupleId, spentOn:");
    expect(remove).not.toMatch(/where:[^}]*userId/);
  });

  it("FR-014: registrar, editar e apagar revalidam Home e Controle", () => {
    expect(actions).toMatch(/function revalidateCoupleExpensePages[\s\S]*HOME_ROUTE[\s\S]*CONTROL_ROUTE/);
  });

  it("FR-015: no Controle individual, o gasto do casal segue com o coração e sem edição", () => {
    render(<ActualExpenseList actualExpenses={[BY_BRUNO]} categories={CATEGORIES} />);
    expect(screen.getByText("Gasto do casal")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar|Apagar/ })).not.toBeInTheDocument();
  });
});

describe("Spec 016 — atalhos da aba Casal (US4)", () => {
  it("FR-017: levam às páginas na aba Casal (rotas da feature 024)", async () => {
    render(await resolveServer(<HomeShortcuts view="couple" />));
    expect(screen.getByRole("link", { name: "Acessar planejamento" })).toHaveAttribute("href", "/pt-BR/planning?view=couple");
    expect(screen.getByRole("link", { name: "Ver controle completo" })).toHaveAttribute("href", "/pt-BR/control?view=couple");
  });
});

describe("Spec 016 — textos nos dois idiomas", () => {
  it("FR-018: as chaves novas existem em pt-BR e en-US", () => {
    expect(Object.keys(ptBR.coupleControl).sort()).toEqual(Object.keys(enUS.coupleControl).sort());
    expect(ptBR.parts.percentOfLimit).toBeTruthy();
    expect(enUS.parts.percentOfLimit).toBeTruthy();
    expect(ptBR.parts.toggleOfLimit).toBeTruthy();
    expect(enUS.parts.toggleOfLimit).toBeTruthy();
  });
});
