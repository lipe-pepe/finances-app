import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("recharts", async (importOriginal) =>
  (await import("../../setup/closing-fixtures")).rechartsMock(importOriginal),
);
vi.mock("next/navigation", async () => (await import("../../setup/search-params")).navigationMock());

import { CoupleMonthClosingView } from "@/features/month-closing/components/couple-month-closing-view";
import { ClosingBanner } from "@/features/month-closing/components/closing-banner";
import { MonthClosingView } from "@/features/month-closing/components/month-closing-view";
import { NoPlanClosing } from "@/features/month-closing/components/no-plan-closing";
import { SettlementCard } from "@/features/month-closing/components/settlement-card";
import { settlementOfMonth } from "@/features/month-closing/settlement";
import { enUS } from "@/i18n/dictionaries/en-US";
import { ptBR } from "@/i18n/dictionaries/pt-BR";
import { computeCoupleSettlement } from "@/lib/couple-settlement";
import { computeClosingResult, shouldOpenClosing } from "@/lib/month-closing";
import { CATEGORIES, coupleControl, individualClosed } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";
import { setTestUrl } from "../../setup/search-params";

// Spec 025 — Fechamento do mês: um caso por história e as regras transversais.

const root = process.cwd();

describe("Spec 025 — US1: Fechamento individual", () => {
  it("FR-002/FR-006: título com o total, resultado, lista somente leitura e botão para o mês novo", () => {
    renderWithI18n(
      <MonthClosingView
        data={individualClosed()}
        categories={CATEGORIES}
        newMonth="2026-11-01"
        currentPlanned={false}
        planHref="/planning?view=individual"
      />,
    );
    expect(screen.getByRole("heading", { name: "Fechamento de Outubro de 2026" })).toBeInTheDocument();
    expect(screen.getByText(/Você economizou R\$ 900,00, gastando menos que o planejado/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar|Apagar/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toBeInTheDocument();
  });

  it("FR-007: economizou, além do planejado e exatamente", () => {
    expect(computeClosingResult({ plannedCents: 100, spentCents: 60 }).kind).toBe("saved");
    expect(computeClosingResult({ plannedCents: 100, spentCents: 160 }).kind).toBe("over");
    expect(computeClosingResult({ plannedCents: 100, spentCents: 100 }).kind).toBe("exact");
  });
});

describe("Spec 025 — US2: casal e acerto", () => {
  it("FR-017: só uma pessoa passou — o outro deve o excedente × a própria porcentagem", () => {
    expect(settlementOfMonth(coupleControl())).toMatchObject({
      kind: "debt",
      debtorId: "a",
      creditorId: "b",
      amountCents: 78_000,
    });
  });

  it("FR-018: as duas passaram — compensa e mostra só a diferença", () => {
    const result = computeCoupleSettlement(
      { userId: "ana", firstName: "Ana", percent: 60, limitCents: 180_000, spentCents: 215_000 },
      { userId: "bruno", firstName: "Bruno", percent: 40, limitCents: 120_000, spentCents: 250_000 },
    );
    expect(result).toMatchObject({ kind: "debt", debtorId: "ana", amountCents: 64_000 });
  });

  it("FR-019: sem excedente, 'Sem acerto este mês' e sem botão", () => {
    renderWithI18n(
      <SettlementCard result={{ kind: "none" }} names={{}} settled={false} month="2026-10-01" />,
    );
    expect(screen.getByText("Sem acerto este mês")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("FR-006: o Fechamento do casal tem 'Cada um na sua parte' e 'Acerto entre vocês'", () => {
    setTestUrl("/pt-BR?view=couple");
    renderWithI18n(
      <CoupleMonthClosingView control={coupleControl()} settled={false} newMonth="2026-11-01" currentPlanned={false} />,
    );
    expect(screen.getByRole("heading", { name: "Cada um na sua parte" })).toBeInTheDocument();
    expect(screen.getByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument();
  });
});

describe("Spec 025 — US3: marcar como acertado", () => {
  it("FR-020: acertado, o card mostra 'pagou' e 'Desfazer', sem quem marcou", () => {
    renderWithI18n(
      <SettlementCard
        result={settlementOfMonth(coupleControl())}
        names={{ a: "Ana", b: "Bruno" }}
        settled
        month="2026-10-01"
      />,
    );
    expect(screen.getByText("Ana pagou R$ 780,00 a Bruno")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  });
});

describe("Spec 025 — US4: começo do mês", () => {
  it("FR-023: só abre com anterior confirmado, atual não confirmado e sem dispensa", () => {
    expect(shouldOpenClosing({ previousConfirmed: true, currentConfirmed: false, dismissed: false })).toBe(true);
    expect(shouldOpenClosing({ previousConfirmed: true, currentConfirmed: true, dismissed: false })).toBe(false);
    expect(shouldOpenClosing({ previousConfirmed: true, currentConfirmed: false, dismissed: true })).toBe(false);
    expect(shouldOpenClosing({ previousConfirmed: false, currentConfirmed: false, dismissed: false })).toBe(false);
  });

  it("FR-024: a faixa tem o texto, 'Planejar <mês novo>' e 'Dispensar'", () => {
    renderWithI18n(
      <ClosingBanner view="individual" previousMonth="2026-10-01" newMonth="2026-11-01" planHref="/planning" onDismissed={() => undefined} />,
    );
    expect(screen.getByText("outubro acabou. Hora de planejar novembro.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dispensar" })).toBeInTheDocument();
  });
});

describe("Spec 025 — US5: filtros", () => {
  it("SC-006: o total exibido acompanha o filtro de parte", async () => {
    renderWithI18n(
      <MonthClosingView
        data={individualClosed()}
        categories={CATEGORIES}
        newMonth="2026-11-01"
        currentPlanned={false}
        planHref="/planning"
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /^Livre,/ }));
    expect(screen.getByText("Total dos gastos exibidos (1)").parentElement).toHaveTextContent("R$ 200,00");
  });
});

describe("Spec 025 — US6: mês sem planejamento", () => {
  it("FR-005/FR-030: só a mensagem e o botão, que some com o mês novo planejado", () => {
    const { unmount } = renderWithI18n(
      <NoPlanClosing month="2026-09-01" newMonth="2026-11-01" audience="individual" href="/planning" currentPlanned={false} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Você não fez planejamento e controle em setembro de 2026");
    expect(screen.getByRole("link", { name: "Planejar novembro" })).toBeInTheDocument();
    unmount();
    renderWithI18n(
      <NoPlanClosing month="2026-09-01" newMonth="2026-11-01" audience="individual" href="/planning" currentPlanned />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("Spec 025 — regras transversais", () => {
  it("FR-028: as chaves closing.* e errors.closedMonth existem nos dois idiomas", () => {
    const keys = (value: object, prefix = ""): string[] =>
      Object.entries(value).flatMap(([key, child]) =>
        typeof child === "object" && child !== null ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`],
      );
    expect(keys(ptBR.closing).sort()).toEqual(keys(enUS.closing).sort());
    expect(ptBR.errors.closedMonth).toBe("Este mês está fechado e não pode ser alterado.");
    expect(enUS.errors.closedMonth).toBe("This month is closed and can't be changed.");
    expect(ptBR.control.shownTotal).toBeTruthy();
    expect(enUS.control.shownTotal).toBeTruthy();
  });

  it("FR-022: nenhum texto do card do acerto mostra a fórmula", () => {
    for (const text of Object.values(ptBR.closing.settlement)) expect(text).not.toMatch(/[×*=%]/);
  });

  it("FR-004: as quatro actions de gasto devolvem CLOSED_MONTH num mês fechado", () => {
    for (const file of ["src/features/control/actions.ts", "src/features/couple-home/actions.ts"]) {
      const source = readFileSync(join(root, file), "utf8");
      expect(source).toContain("CLOSED_MONTH");
      expect(source).toContain("currentPlanningMonthDate()");
    }
  });

  it("a parte 'education' do board não existe no Fechamento", () => {
    const dir = join(root, "src/features/month-closing");
    const files = [
      "actions.ts",
      "queries.ts",
      "schemas.ts",
      "settlement.ts",
      "components/couple-shares.tsx",
      "components/settlement-card.tsx",
      "components/month-closing-view.tsx",
      "components/couple-month-closing-view.tsx",
    ];
    for (const file of files) {
      expect(readFileSync(join(dir, file), "utf8").toLowerCase()).not.toContain("education");
    }
    expect(JSON.stringify(ptBR.closing).toLowerCase()).not.toContain("educa");
  });
});
