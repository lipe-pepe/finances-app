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
vi.mock("@/features/control/components/actual-expense-form", () => ({
  ActualExpenseForm: ({ target }: { target: string }) => <p>formulário {target}</p>,
}));
vi.mock("@/features/control/components/actual-expense-sheet", () => ({
  ActualExpenseSheetProvider: ({ target, children }: { target: string; children: ReactNode }) => (
    <div data-testid={`sheet-${target}`}>{children}</div>
  ),
  RegisterExpenseButton: ({ target }: { target: string }) => <p>botão {target}</p>,
}));
vi.mock("@/features/control/components/control-dashboard", () => ({
  ControlDashboard: () => <p>controle individual</p>,
}));
vi.mock("@/features/couple-control/components/couple-control-dashboard", () => ({
  CoupleControlDashboard: () => <p>controle do casal</p>,
}));
vi.mock("@/features/couple/components/no-partner-card", () => ({
  NoPartnerCard: () => <p>convite de parceiro</p>,
}));
vi.mock("@/features/home/components/home-month-states", () => ({
  UnplannedMonthCard: ({ href }: { href: string }) => <p>convite a planejar em {href}</p>,
}));
const couple = vi.fn();
const coupleData = vi.fn();
vi.mock("@/features/couple/queries", () => ({ getCouple: () => couple() }));
vi.mock("@/features/couple-control/queries", () => ({ getCoupleControlData: () => coupleData() }));
vi.mock("@/features/control/queries", () => ({ getControlData: async () => ({ categories: [] }) }));

import ControlPage from "@/app/[lang]/control/page";
import { setTestUrl } from "../../setup/search-params";

// Controle com as abas Casal e Individual (feature 024, US1)

describe("página Controle", () => {
  beforeEach(() => {
    setTestUrl("/pt-BR/control?view=couple");
    redirect.mockReset();
    couple.mockReset().mockResolvedValue({});
    coupleData.mockReset().mockResolvedValue({ status: "open", categories: [] });
  });

  it.each([
    ["sem casal", null, null, "convite de parceiro"],
    ["não confirmado", {}, { status: "unplanned" }, "convite a planejar em /couple-planning"],
    ["confirmado", {}, { status: "open", categories: [] }, "controle do casal"],
  ])("aba Casal %s: sem redirect e com as abas (FR-008)", async (_, partner, data, text) => {
    couple.mockResolvedValue(partner);
    coupleData.mockResolvedValue(data);
    render(await ControlPage());
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Individual" })).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("o registro grava no alvo da aba", async () => {
    render(await ControlPage());
    expect(screen.getByText("formulário couple")).toBeInTheDocument();
    expect(screen.getByText("botão couple")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Individual" }));
    expect(screen.getByText("formulário individual")).toBeInTheDocument();
    expect(screen.queryByText("formulário couple")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Controle individual" })).toBeInTheDocument();
  });
});
