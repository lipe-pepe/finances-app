import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import {
  COUPLE_PLANNING_PATH,
  COUPLE_PLAN_PAGE_PATH,
  PERSONAL_PLANNING_PATH,
  PLANNING_PATH,
} from "@/lib/app-routes";
import { getCoupleShare } from "@/lib/couple-share";
import { parseHomeView, resolveIndividualPlanHref } from "@/lib/home-view";
import { getPersonalReview } from "@/lib/personal-review";
import { flowRedirectPath, resolveFlowRedirect } from "@/lib/planning-flow";
import { canOpenStep, resolvePlanningStep } from "@/lib/planning-step";

// Teste unitário rastreável à spec specs/015-planning-journey/spec.md (Princípio II).

const ROOT = resolve(__dirname, "../../..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");

describe("Spec 015 — Home abre no lugar certo e leva ao fluxo certo (US1)", () => {
  it("FR-001: a aba inicial é a do casal para quem tem casal e a Individual para quem não tem", () => {
    expect(parseHomeView(undefined, true)).toBe("couple");
    expect(parseHomeView(undefined, false)).toBe("individual");
    // Um ?view= válido vale em qualquer caso
    expect(parseHomeView("individual", true)).toBe("individual");
    expect(parseHomeView("couple", false)).toBe("couple");
  });

  it("FR-003: o Planejar da aba Individual leva ao destino certo para cada caso", () => {
    expect(resolveIndividualPlanHref({ hasCouple: false })).toBe(PERSONAL_PLANNING_PATH);
    expect(resolveIndividualPlanHref({ hasCouple: true, coupleConfirmed: false })).toBe(COUPLE_PLANNING_PATH);
    expect(resolveIndividualPlanHref({ hasCouple: true, coupleConfirmed: true })).toBe(PLANNING_PATH);
  });
});

describe("Spec 015 — mês planejado é o mês confirmado (FR-004)", () => {
  it("FR-004: a leitura do planejamento usa personal_plannings.confirmed_at, não a existência de ganhos", () => {
    const queries = read("src/features/planning/queries.ts");
    expect(queries).toContain("prisma.personalPlanning");
    expect(queries).toMatch(/hasPlanning: personalPlanning\?\.confirmedAt != null/);
    expect(queries).not.toMatch(/hasPlanning: (incomes|incomeRows)\.length > 0/);
  });

  it("FR-004: a migração marca como confirmado todo mês que já tem ganho e protege a tabela com RLS", () => {
    const sql = read("prisma/migrations/20261122000000_personal_plannings/migration.sql");
    expect(sql).toMatch(/INSERT INTO "personal_plannings"[\s\S]*SELECT DISTINCT "user_id", "month"[\s\S]*FROM "incomes"/);
    expect(sql).toContain('ALTER TABLE "personal_plannings" ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain("FOR SELECT TO authenticated");
    expect(sql).not.toMatch(/ON "personal_plannings"\s+FOR (INSERT|UPDATE|DELETE)/);
  });

  it("FR-004: o estado do fluxo vem dos três carimbos; confirmado abre a Revisão", () => {
    const nothing = { incomeSaved: false, expensesSaved: false, confirmed: false };
    expect(resolvePlanningStep(nothing)).toBe("income");
    expect(resolvePlanningStep({ ...nothing, incomeSaved: true })).toBe("expenses");
    expect(resolvePlanningStep({ ...nothing, incomeSaved: true, expensesSaved: true })).toBe("review");
    expect(canOpenStep(nothing, "review")).toBe(false);
  });

  it("FR-004a: a confirmação exige renda e é idempotente (a action só grava confirmed_at se nulo)", () => {
    const action = read("src/features/personal-planning/actions.ts");
    expect(action).toContain('fail({ code: "INCOME_REQUIRED" })');
    expect(action).toMatch(/confirmedAt: null[\s\S]*data: \{ confirmedAt: now \}/);
  });
});

describe("Spec 015 — Revisão individual (FR-012, FR-013)", () => {
  // Exemplo do quickstart: receita 5.000, Presente 70%, Livre 20%, 2.000 essenciais, 500 livres, 1.000 metas
  const review = getPersonalReview({
    revenueCents: 500_000,
    presentPercentage: 70,
    freePercentage: 20,
    essentialsCents: 200_000,
    freeCents: 50_000,
    goalsCents: 100_000,
  });

  it("FR-012: mostra o reservado, o planejado e o restante de cada momento e parte", () => {
    expect(review.present).toEqual({ reservedCents: 350_000, plannedCents: 250_000, remainingCents: 100_000, excessCents: 0 });
    expect(review.essentials.reservedCents).toBe(250_000);
    expect(review.free.reservedCents).toBe(100_000);
    expect(review.future).toEqual({ reservedCents: 150_000, plannedCents: 100_000, remainingCents: 50_000, excessCents: 0 });
  });

  it("FR-013: planejado acima do reservado deixa o restante negativo e dá o valor excedido", () => {
    const over = getPersonalReview({
      revenueCents: 500_000,
      presentPercentage: 70,
      freePercentage: 20,
      essentialsCents: 300_000,
      freeCents: 50_000,
      goalsCents: 100_000,
    });
    expect(over.essentials).toMatchObject({ remainingCents: -50_000, excessCents: 50_000 });
  });
});

describe("Spec 015 — fluxos fechados e página do casal (US6)", () => {
  it("FR-015a: com casal ou com o mês confirmado, o fluxo individual leva a outro lugar", () => {
    expect(resolveFlowRedirect({ flow: "personal", hasCouple: true })).toBe("other-flow");
    expect(flowRedirectPath("personal", "other-flow")).toBe(COUPLE_PLANNING_PATH);
    expect(resolveFlowRedirect({ flow: "personal", hasCouple: false, confirmed: true })).toBe("free-page");
    expect(flowRedirectPath("personal", "free-page")).toBe(PLANNING_PATH);
  });

  it("FR-015b: com o planejamento do casal confirmado, o fluxo do casal leva à página livre do casal", () => {
    expect(resolveFlowRedirect({ flow: "couple", hasCouple: true, confirmed: true })).toBe("free-page");
    expect(flowRedirectPath("couple", "free-page")).toBe(COUPLE_PLAN_PAGE_PATH);
    // E as Server Actions de salvar etapa recusam o mês confirmado
    const actions = read("src/features/couple-planning/actions.ts");
    expect(actions.match(/code: "ALREADY_CONFIRMED"/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("FR-015c: a página livre do casal só abre com casal formado e planejamento confirmado", () => {
    expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: false })).toBe("home");
    expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: true, confirmed: false })).toBe("other-flow");
    expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: true, confirmed: true })).toBeNull();
  });

  it("a proteção fica em cada página e não no layout, que não re-renderiza na navegação (research R4)", () => {
    const layout = read("src/app/[lang]/personal-planning/layout.tsx");
    expect(layout).not.toContain("redirect(");
    for (const page of ["page", "income/page", "expenses/page", "review/page"]) {
      expect(read(`src/app/[lang]/personal-planning/${page}.tsx`)).toContain("guardPersonalFlow");
      expect(read(`src/app/[lang]/couple-planning/${page}.tsx`)).toContain("guardCoupleFlow");
    }
  });
});

describe("Spec 015 — parte do casal no Planejamento individual (US4)", () => {
  it("FR-018, SC-004: exemplo do US4 (rendas 9.000 e 6.000) e as partes somam o total do casal", () => {
    const share = getCoupleShare({
      first: { incomeCents: 900_000 },
      second: { incomeCents: 600_000 },
      essentialsCents: 680_000,
      freeCents: 52_000,
      goalsCents: 350_000,
    });
    expect(share.first).toEqual({ essentialsCents: 408_000, freeCents: 31_200, goalsCents: 210_000 });
    expect(share.second).toEqual({ essentialsCents: 272_000, freeCents: 20_800, goalsCents: 140_000 });
    expect(share.first.goalsCents + share.second.goalsCents).toBe(350_000);
  });

  it("FR-021: o valor é calculado na leitura e nunca gravado numa tabela do individual", () => {
    const queries = read("src/features/planning/queries.ts");
    expect(queries).toContain("getCoupleShareOfMonth");
    const share = read("src/features/couple-planning/queries.ts");
    expect(share).toMatch(/export async function getCoupleShareOfMonth/);
    expect(share).not.toMatch(/getCoupleShareOfMonth[\s\S]{0,1500}prisma\.(expense|goal)\.(create|update|upsert)/);
  });
});

describe("Spec 015 — gastos do casal no Controle (US5)", () => {
  it("FR-023 e FR-024: o Controle lê só os gastos do casal de quem registrou e o item não se edita", () => {
    const queries = read("src/features/control/queries.ts");
    expect(queries).toMatch(/prisma\.coupleActualExpense\.findMany\(\{\s*where: \{ userId, spentOn \}/);
    const list = read("src/features/control/components/actual-expense-list.tsx");
    expect(list).toContain('item.source === "personal"');
    // As actions de editar e apagar continuam só em actual_expenses
    const actions = read("src/features/control/actions.ts");
    expect(actions).not.toContain("coupleActualExpense");
  });
});

describe("Spec 015 — textos nos dois idiomas", () => {
  it("os textos novos existem em pt-BR e en-US", () => {
    expect(ptBR.home.personalPlanningPending).toContain("{month}");
    expect(enUS.home.personalPlanningPending).toContain("{month}");
    expect(ptBR.planning.coupleShare.name).toBe("Gastos do Casal");
    expect(enUS.planning.coupleShare.name).toBe("Couple expenses");
    expect(ptBR.planning.confirmIndividual).toBe("Confirmar planejamento individual");
    expect(enUS.planning.confirmIndividual).toBe("Confirm individual plan");
    expect(ptBR.control.coupleExpenseLabel).toBe("Gasto do casal");
    expect(enUS.control.coupleExpenseLabel).toBe("Couple expense");
  });
});
