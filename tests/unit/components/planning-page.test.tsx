import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirect = vi.fn();
vi.mock("next/navigation", async () =>
  (await import("../../setup/search-params")).navigationMock({ redirect: (url: string) => redirect(url) }),
);
vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());
vi.mock("@/lib/auth", () => ({ requireUserId: async () => "user-1" }));
vi.mock("@/features/view/components/view-scope", async () => {
  const { ViewProvider } = await import("@/features/view/components/view-provider");
  return {
    ViewScope: ({ hasCouple, children }: { hasCouple: boolean; children: ReactNode }) => (
      <ViewProvider hasCouple={hasCouple} color="blue">
        {children}
      </ViewProvider>
    ),
  };
});
vi.mock("@/features/planning/components/app-header", () => ({ AppHeader: () => null }));
vi.mock("@/features/planning/components/planning-tabs", () => ({
  PlanningTabs: () => <p>planejamento individual</p>,
}));
vi.mock("@/features/couple-planning/components/couple-plan-page/couple-plan-tabs", () => ({
  CouplePlanTabs: () => <p>planejamento do casal</p>,
}));
vi.mock("@/features/couple/components/no-partner-card", () => ({
  NoPartnerCard: () => <p>convite de parceiro</p>,
}));
vi.mock("@/features/home/components/home-month-states", () => ({
  UnplannedMonthCard: ({ href }: { href: string }) => <p>convite a planejar em {href}</p>,
}));
vi.mock("@/features/planning/components/plan-month-notice", () => ({ PlanMonthNotice: () => null }));
vi.mock("@/features/planning/components/confirm-personal-planning-button", () => ({
  ConfirmPersonalPlanningButton: () => null,
}));
vi.mock("@/features/expenses/components/expense-section", () => ({ ExpenseSection: () => null }));
vi.mock("@/features/goals/components/goal-section", () => ({ GoalSection: () => null }));
vi.mock("@/features/incomes/components/income-section", () => ({ IncomeSection: () => null }));
vi.mock("@/features/allocation/components/allocation-section", () => ({ AllocationSection: () => null }));
vi.mock("@/features/lists/components/planning-list-picker", () => ({ PlanningListPicker: () => null }));
vi.mock("@/features/allocation/actions", () => ({ saveAllocation: vi.fn() }));
const couple = vi.fn();
const status = vi.fn();
vi.mock("@/features/couple/queries", () => ({ getCouple: () => couple() }));
vi.mock("@/features/couple-planning/queries", () => ({
  getCouplePlanningStatus: () => status(),
  getCouplePlanPageData: async () => ((await couple()) ? {} : null),
}));
vi.mock("@/features/planning/queries", () => ({
  getPlanningData: async () => ({ hasPlanning: true, incomes: [], expenses: [], goals: [], categories: [] }),
}));
vi.mock("@/features/lists/queries", () => ({
  EMPTY_LIST_ITEMS: { pending: [], wish: [], goal: [] },
  getListItems: async () => null,
}));

import PlanningPage from "@/app/[lang]/planning/page";
import { setTestUrl } from "../../setup/search-params";

// Planejamento com as abas Casal e Individual (feature 024, US1)

describe("página Planejamento", () => {
  beforeEach(() => {
    setTestUrl("/pt-BR/planning?view=couple");
    redirect.mockReset();
    couple.mockReset().mockResolvedValue({});
    status.mockReset().mockResolvedValue({ confirmed: true });
  });

  it.each([
    ["sem casal", null, null, "convite de parceiro"],
    ["não confirmado", {}, { confirmed: false }, "convite a planejar em /couple-planning"],
    ["confirmado", {}, { confirmed: true }, "planejamento do casal"],
  ])("aba Casal %s: sem redirect e com as abas (FR-008)", async (_, partner, planning, text) => {
    couple.mockResolvedValue(partner);
    status.mockResolvedValue(planning);
    render(await PlanningPage());
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Individual" })).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("trocar de aba muda título, conteúdo e destino do Voltar", async () => {
    render(await PlanningPage());
    expect(screen.getByRole("heading", { name: "Planejamento do casal" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Individual" }));
    expect(screen.getByRole("heading", { name: "Planejamento individual" })).toBeInTheDocument();
    expect(screen.getByText("planejamento individual")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/pt-BR?view=individual");
  });
});
