import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/dictionaries", async () => (await import("../../setup/i18n")).serverI18nMock());

import { PlanMonthNotice } from "@/features/planning/components/plan-month-notice";
import { PlanningHeading } from "@/features/planning/components/planning-heading";
import { resolveServer, serverI18nState } from "../../setup/i18n";

// Mês planejado e aviso de mês sem planejamento (feature 010, FR-002 e FR-007)

async function inEnglish(run: () => Promise<void>) {
  serverI18nState.locale = "en-US";
  try {
    await run();
  } finally {
    serverI18nState.locale = undefined;
  }
}

describe("PlanningHeading", () => {
  it("mostra o mês que está sendo planejado, nos dois idiomas", async () => {
    const { unmount } = render(await resolveServer(<PlanningHeading month="2026-11-01" />));
    expect(screen.getByRole("heading", { name: "Planejamento" })).toBeInTheDocument();
    expect(screen.getByText("Novembro de 2026")).toBeInTheDocument();
    unmount();
    await inEnglish(async () => {
      render(await resolveServer(<PlanningHeading month="2026-11-01" />));
      expect(screen.getByText("November 2026")).toBeInTheDocument();
    });
  });
});

describe("PlanMonthNotice", () => {
  it("convida a planejar o mês, sem nenhum botão", async () => {
    render(await resolveServer(<PlanMonthNotice month="2026-12-01" />));
    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent("Faça o planejamento de dezembro");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("usa o nome do mês em inglês", async () => {
    await inEnglish(async () => {
      render(await resolveServer(<PlanMonthNotice month="2026-12-01" />));
      expect(screen.getByRole("status")).toHaveTextContent("Plan December");
    });
  });
});
