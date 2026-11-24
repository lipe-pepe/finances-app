import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

import { AppLogo } from "@/components/app-logo";
import { BackLink } from "@/components/back-link";
import { ActualExpenseList } from "@/features/control/components/actual-expense-list";
import { MonthOverview } from "@/features/control/components/month-overview";
import { CoupleControlDashboard } from "@/features/couple-control/components/couple-control-dashboard";
import { CoupleSplitSummary } from "@/features/couple-planning/components/couple-plan-page/couple-split-summary";
import { HOME_COUPLE_SEARCH } from "@/lib/app-routes";
import { buildCoupleChartViewUrl, parseCoupleChartView } from "@/lib/couple-chart-view";
import type { CoupleControlExpense, CoupleControlPerson } from "@/lib/couple-control";
import { formatPlanningMonth } from "@/lib/planning-month";
import { renderWithI18n } from "../../setup/i18n";

// Teste unitário rastreável à spec specs/017-ui-adjustments/spec.md (Princípio II): um cenário de
// cada história de usuário.

const ANA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BRUNO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const FOOD = "1c7f9b8e-3f7e-4c9a-9d55-6f1d2c3b4a59";
const CATEGORIES = [{ id: FOOD, name: "Alimentação" }];
const PEOPLE: [CoupleControlPerson, CoupleControlPerson] = [
  { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, limitCents: 600000 },
  { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, limitCents: 400000 },
];
const EXPENSE: CoupleControlExpense = {
  id: "e1",
  name: "Mercado",
  amountCents: 120000,
  categoryId: FOOD,
  categoryName: "Alimentação",
  spentOn: "2026-11-08",
  part: "essentials",
  source: "couple",
  paidByUserId: ANA,
};

describe("Spec 017 — Ajustes de interface", () => {
  it("US1: o mês vai no subtítulo e cada pessoa vê a sua parte com valor e % (60/40)", () => {
    expect(formatPlanningMonth("2026-11-01", "pt-BR")).toBe("Novembro de 2026");
    expect(formatPlanningMonth("2026-11-01", "en-US")).toBe("November 2026");
    renderWithI18n(
      <CoupleSplitSummary
        moment="present"
        people={[
          { userId: ANA, firstName: "Ana", color: "pink", isMe: true, percent: 60, presentCents: 60000, futureCents: 30000 },
          { userId: BRUNO, firstName: "Bruno", color: "green", isMe: false, percent: 40, presentCents: 40000, futureCents: 20000 },
        ]}
      />,
    );
    const rows = within(screen.getByRole("list", { name: "Divisão entre o casal" })).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(/Ana.*R\$ 600,00.*60%/);
    expect(rows[1]).toHaveTextContent(/Bruno.*R\$ 400,00.*40%/);
  });

  it("US2: abre em Quem gastou e Tipo de gasto vai para ?chart=type", async () => {
    expect(parseCoupleChartView(undefined)).toBe("people");
    expect(parseCoupleChartView("type")).toBe("type");
    expect(buildCoupleChartViewUrl("type")).toBe("/control/couple?chart=type");

    const replaceState = vi.spyOn(window.history, "replaceState");
    renderWithI18n(
      <CoupleControlDashboard
        today="2026-11-09"
        categories={CATEGORIES}
        people={PEOPLE}
        expenses={[EXPENSE]}
        partPercentages={{ essentials: 60, free: 40 }}
        presentLimitCents={1000000}
        partLimitCents={{ essentials: 600000, free: 400000 }}
        initialView={parseCoupleChartView(undefined)}
      />,
    );
    expect(screen.getByTestId(`chart-legend-${ANA}`)).toBeInTheDocument();
    expect(screen.getByTestId("chart-legend-together")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tipo de gasto" }));
    expect(screen.getByTestId("chart-legend-total")).toHaveTextContent("Tudo");
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/pt-BR/control/couple?chart=type");
    replaceState.mockRestore();
  });

  it("US3: com showTotal, a linha Tudo aparece sem parte ativa e some com uma parte ativa", () => {
    const props = {
      actualExpenses: [{ ...EXPENSE, source: "personal" as const }],
      endDate: "2026-11-09",
      monthLabel: "Novembro de 2026",
      partPercentages: { essentials: 65, free: 5 },
      presentLimitCents: 700000,
      partLimitCents: { essentials: 650000, free: 50000 },
      onTogglePart: vi.fn(),
      showTotal: true,
    };
    const { rerender } = renderWithI18n(<MonthOverview {...props} activePart={null} />);
    expect(screen.getByTestId("chart-legend-total")).toHaveTextContent("Limite R$ 7.000,00");
    rerender(<MonthOverview {...props} activePart="free" />);
    expect(screen.queryByTestId("chart-legend-total")).not.toBeInTheDocument();
  });

  it("US4: o Voltar leva à Home na aba certa", async () => {
    render(await BackLink({ href: `/pt-BR${HOME_COUPLE_SEARCH}` }));
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/pt-BR?view=couple");
  });

  it("US5: o nome da categoria só aparece no tooltip do ícone", async () => {
    renderWithI18n(<ActualExpenseList actualExpenses={[{ ...EXPENSE, source: "personal" }]} categories={CATEGORIES} />);
    expect(screen.queryByText("Alimentação")).not.toBeInTheDocument();
    await userEvent.hover(screen.getByRole("button", { name: "Alimentação" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Alimentação");
  });

  it("US6: a logo tem uma versão clara e uma escura, com o nome do produto no alt", () => {
    const { container } = render(<AppLogo />);
    const images = [...container.querySelectorAll("img")];
    expect(images.map((image) => image.getAttribute("alt"))).toEqual(["finances", ""]);
    expect(images[0]).toHaveClass("dark:hidden");
    expect(images[1]).toHaveClass("hidden", "dark:block");
  });
});
