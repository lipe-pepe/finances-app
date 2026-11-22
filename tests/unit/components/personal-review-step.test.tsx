import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const confirmPersonalPlanning = vi.fn();
vi.mock("@/features/personal-planning/actions", () => ({
  confirmPersonalPlanning: (...args: unknown[]) => confirmPersonalPlanning(...args),
}));

import { PersonalReviewStep } from "@/features/personal-planning/components/personal-review-step";
import type { PersonalReviewData } from "@/features/personal-planning/queries";
import { getPersonalReview } from "@/lib/personal-review";

// Revisão do fluxo individual (feature 015, US2, FR-012 e FR-013)

function dataOf(overrides: Partial<Omit<PersonalReviewData, "review">> = {}): PersonalReviewData {
  const base = {
    month: "2026-11-01",
    previousMonth: "2026-10-01",
    revenueCents: 500_000,
    presentPercentage: 70,
    freePercentage: 20,
    essentialsCents: 200_000,
    freeCents: 50_000,
    goalsCents: 100_000,
    ...overrides,
  };
  return { ...base, review: getPersonalReview(base) };
}

describe("PersonalReviewStep", () => {
  beforeEach(() => {
    push.mockClear();
    confirmPersonalPlanning.mockReset();
  });

  it("mostra renda, divisão e planejado com os valores do exemplo", () => {
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    const income = screen.getByRole("region", { name: "Renda de outubro" });
    expect(within(income).getByText("R$ 5.000,00")).toBeInTheDocument();

    const split = screen.getByRole("region", { name: "Divisão" });
    expect(within(split).getByText("Momento Presente · 70% da receita")).toBeInTheDocument();
    expect(within(split).getByText("R$ 3.500,00")).toBeInTheDocument();
    expect(within(split).getByText("Gastos Essenciais · 50% da receita")).toBeInTheDocument();
    expect(within(split).getByText("R$ 2.500,00")).toBeInTheDocument();
    expect(within(split).getByText("Livre · 20% da receita")).toBeInTheDocument();
    expect(within(split).getByText("R$ 1.000,00")).toBeInTheDocument();
    expect(within(split).getByText("Momento Futuro · 30% da receita")).toBeInTheDocument();
    expect(within(split).getByText("R$ 1.500,00")).toBeInTheDocument();

    const planned = screen.getByRole("region", { name: "Planejado para novembro" });
    expect(within(planned).getByText("R$ 2.000,00")).toBeInTheDocument();
    expect(within(planned).getByText("R$ 500,00")).toBeInTheDocument();
    expect(within(planned).getByText("R$ 1.000,00")).toBeInTheDocument();
    expect(within(planned).getByText("R$ 3.500,00")).toBeInTheDocument();
  });

  it("mostra o que sobra de cada momento e parte, sem alerta quando tudo cabe", () => {
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    const remaining = screen.getByRole("region", { name: "Restante" });
    // Presente 1.000, Essenciais 500, Livre 500, Futuro 500
    expect(within(remaining).getAllByText("R$ 500,00")).toHaveLength(3);
    expect(within(remaining).getByText("R$ 1.000,00")).toBeInTheDocument();
    expect(screen.queryByText("Planejado acima do reservado")).not.toBeInTheDocument();
  });

  it("planejado acima do reservado mostra alerta por parte e restante negativo com sinal de menos", () => {
    renderWithI18n(
      <PersonalReviewStep data={dataOf({ essentialsCents: 300_000, freeCents: 50_000, goalsCents: 200_000 })} />,
    );
    const alerts = screen.getAllByRole("alert").filter((alert) => alert.textContent?.includes("acima do reservado"));
    // Essenciais (+500) e Futuro (+500); o Momento Presente soma 3.500 contra 3.500 reservados
    expect(alerts).toHaveLength(2);
    expect(screen.getByText("Gastos Essenciais passa o valor reservado em R$ 500,00.")).toBeInTheDocument();
    expect(screen.getByText("Momento Futuro passa o valor reservado em R$ 500,00.")).toBeInTheDocument();
    const remaining = screen.getByRole("region", { name: "Restante" });
    const negative = within(remaining).getAllByText("−R$ 500,00");
    expect(negative.length).toBeGreaterThan(0);
    expect(negative[0]).toHaveClass("text-destructive");
  });

  it("não mostra parceiro, proporção nem gastos do casal", () => {
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    expect(screen.queryByText(/casal/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Parte de/)).not.toBeInTheDocument();
  });

  it("Confirmar planejamento chama a action e leva à Home, aba Individual", async () => {
    confirmPersonalPlanning.mockResolvedValue({ ok: true, data: { month: "2026-11-01" } });
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR?view=individual"));
    expect(confirmPersonalPlanning).toHaveBeenCalledWith({ month: "2026-11-01" });
  });

  it("os botões Editar levam às etapas 1 e 2 e Voltar à etapa Gastos", () => {
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    const edits = screen.getAllByRole("link", { name: /Editar/ });
    const hrefs = edits.map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/pt-BR/personal-planning/income");
    expect(hrefs).toContain("/pt-BR/personal-planning/expenses");
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/pt-BR/personal-planning/expenses");
  });

  it("erro ao confirmar mostra a mensagem e libera o botão", async () => {
    confirmPersonalPlanning.mockResolvedValue({ ok: false, error: { code: "INCOME_REQUIRED" } });
    renderWithI18n(<PersonalReviewStep data={dataOf()} />);
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento" }));
    expect(await screen.findByText("Registre ao menos uma fonte de renda para continuar.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar planejamento" })).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });
});
