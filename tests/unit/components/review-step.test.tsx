import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const confirmCouplePlanning = vi.fn();
vi.mock("@/features/couple-planning/actions", () => ({
  confirmCouplePlanning: (...args: unknown[]) => confirmCouplePlanning(...args),
}));

import { ReviewStep } from "@/features/couple-planning/components/review-step";
import type { CoupleReview, CoupleReviewPerson } from "@/features/couple-planning/queries";

// Revisão do planejamento do casal (feature 012, US3)

function person(overrides: Partial<CoupleReviewPerson>): CoupleReviewPerson {
  return {
    userId: "u",
    firstName: "Ana",
    initials: "A",
    avatarUrl: null,
    isMe: true,
    color: "orange",
    splitOrder: 1,
    incomeCents: 0,
    percent: 0,
    shareCents: 0,
    remainingCents: 0,
    ...overrides,
  };
}

// Exemplo do design: 9.000 / 6.000 de renda e 10.820 planejados
const REVIEW: CoupleReview = {
  month: "2026-11-01",
  previousMonth: "2026-10-01",
  people: [
    person({ userId: "a", firstName: "Ana", incomeCents: 900_000, percent: 60, shareCents: 649_200, remainingCents: 250_800 }),
    person({
      userId: "b",
      firstName: "Bruno",
      isMe: false,
      color: "cyan",
      splitOrder: 2,
      incomeCents: 600_000,
      percent: 40,
      shareCents: 432_800,
      remainingCents: 167_200,
    }),
  ],
  incomeTotalCents: 1_500_000,
  essentialsCents: 700_000,
  freeCents: 182_000,
  goalsCents: 200_000,
  plannedCents: 1_082_000,
  excessCents: 0,
};

const OVER: CoupleReview = {
  ...REVIEW,
  people: [
    person({ userId: "a", firstName: "Ana", incomeCents: 100_000, percent: 50, shareCents: 125_000, remainingCents: -25_000 }),
    person({
      userId: "b",
      firstName: "Bruno",
      isMe: false,
      color: "cyan",
      splitOrder: 2,
      incomeCents: 100_000,
      percent: 50,
      shareCents: 125_000,
      remainingCents: -25_000,
    }),
  ],
  incomeTotalCents: 200_000,
  plannedCents: 250_000,
  essentialsCents: 250_000,
  freeCents: 0,
  goalsCents: 0,
  excessCents: 50_000,
};

describe("ReviewStep", () => {
  beforeEach(() => {
    push.mockClear();
    confirmCouplePlanning.mockReset();
  });

  it("mostra o card de renda do mês anterior com a renda de cada pessoa e o total", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    const card = screen.getByRole("region", { name: "Renda de outubro" });
    expect(within(card).getByText("Ana").nextSibling).toHaveTextContent("R$ 9.000,00");
    expect(within(card).getByText("Bruno").nextSibling).toHaveTextContent("R$ 6.000,00");
    expect(within(card).getByText("Renda total do casal").nextSibling).toHaveTextContent("R$ 15.000,00");
  });

  it("mostra o card planejado com os grupos e o total planejado", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    const card = screen.getByRole("region", { name: "Planejado para novembro" });
    expect(within(card).getByText("Gastos essenciais").nextSibling).toHaveTextContent("R$ 7.000,00");
    expect(within(card).getByText("Gastos livres").nextSibling).toHaveTextContent("R$ 1.820,00");
    expect(within(card).getByText("Metas").nextSibling).toHaveTextContent("R$ 2.000,00");
    expect(within(card).getByText("Total planejado").nextSibling).toHaveTextContent("R$ 10.820,00");
  });

  it("Editar dos cards são links para as etapas 1 e 2", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    expect(screen.getByRole("link", { name: /Editar.*Renda de outubro/ })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning/income",
    );
    expect(screen.getByRole("link", { name: /Editar.*Planejado para novembro/ })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning/expenses",
    );
  });

  it("divide o planejado entre o casal (exemplo do design)", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    expect(screen.getByRole("heading", { name: "Divisão entre o casal" })).toBeInTheDocument();
    const ana = screen.getByRole("article", { name: "Ana" });
    expect(within(ana).getByText("60%")).toBeInTheDocument();
    expect(within(ana).getByText("Parte de Ana no planejado").nextSibling).toHaveTextContent("R$ 6.492,00");
    expect(within(ana).getByText("Restante da renda de Ana").nextSibling).toHaveTextContent("R$ 2.508,00");
    const bruno = screen.getByRole("article", { name: "Bruno" });
    expect(within(bruno).getByText("40%")).toBeInTheDocument();
    expect(within(bruno).getByText("Parte de Bruno no planejado").nextSibling).toHaveTextContent("R$ 4.328,00");
    expect(within(bruno).getByText("Restante da renda de Bruno").nextSibling).toHaveTextContent("R$ 1.672,00");
    expect(screen.queryByText("Planejado acima da renda")).not.toBeInTheDocument();
  });

  it("a faixa de cada card usa a cor da pessoa (feature 013, FR-008)", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    const stripe = (name: string) => screen.getByRole("article", { name }).firstElementChild;
    expect(stripe("Ana")).toHaveClass("bg-user-orange");
    expect(stripe("Bruno")).toHaveClass("bg-user-cyan");
  });

  it("acima da renda mostra o alerta e o restante negativo com '−' e o token de alerta", () => {
    renderWithI18n(<ReviewStep review={OVER} />);
    expect(screen.getByText("Planejado acima da renda")).toBeInTheDocument();
    expect(screen.getByText("O total planejado passa a renda do casal em R$ 500,00.")).toBeInTheDocument();
    const ana = screen.getByRole("article", { name: "Ana" });
    const remaining = within(ana).getByText("Restante da renda de Ana").nextSibling as HTMLElement;
    expect(remaining).toHaveTextContent("−R$ 250,00");
    expect(remaining).toHaveClass("text-destructive");
  });

  it("Voltar é um link para a etapa 2", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />);
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/pt-BR/couple-planning/expenses",
    );
  });

  it("Confirmar mostra carregamento, chama a action e leva à aba Casal da Home", async () => {
    const user = userEvent.setup();
    let resolveConfirm: (value: unknown) => void = () => {};
    confirmCouplePlanning.mockImplementation(() => new Promise((resolve) => (resolveConfirm = resolve)));
    renderWithI18n(<ReviewStep review={REVIEW} />);
    await user.click(screen.getByRole("button", { name: "Confirmar planejamento" }));

    const busy = await screen.findByRole("button", { name: "Confirmando…" });
    expect(busy).toBeDisabled();
    expect(confirmCouplePlanning).toHaveBeenCalledWith({ month: "2026-11-01" });

    resolveConfirm({ ok: true, data: { month: "2026-11-01" } });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/pt-BR?view=couple"));
  });

  it("falha mantém a tela e mostra o erro", async () => {
    const user = userEvent.setup();
    confirmCouplePlanning.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderWithI18n(<ReviewStep review={REVIEW} />);
    await user.click(screen.getByRole("button", { name: "Confirmar planejamento" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Confirmar planejamento" })).toBeEnabled();
  });

  it("funciona em en-US", () => {
    renderWithI18n(<ReviewStep review={REVIEW} />, { locale: "en-US" });
    expect(screen.getByRole("heading", { name: "Split between the couple" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Income of October" })).toBeInTheDocument();
  });
});
