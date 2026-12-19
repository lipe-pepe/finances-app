import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const markCoupleSettlement = vi.fn();
const undoCoupleSettlement = vi.fn();
vi.mock("@/features/month-closing/actions", () => ({
  markCoupleSettlement: (...args: unknown[]) => markCoupleSettlement(...args),
  undoCoupleSettlement: (...args: unknown[]) => undoCoupleSettlement(...args),
  dismissMonthClosing: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { SettlementCard } from "@/features/month-closing/components/settlement-card";
import { settlementOfMonth } from "@/features/month-closing/settlement";
import { computeCoupleSettlement } from "@/lib/couple-settlement";
import { coupleControl } from "../../setup/closing-fixtures";
import { renderWithI18n } from "../../setup/i18n";

// Card "Acerto entre vocês" (spec 025, FR-017 a FR-022, US2 e US3)

const NAMES = { a: "Ana", b: "Bruno" };
const DEBT = settlementOfMonth(coupleControl());

function renderCard(props: Partial<Parameters<typeof SettlementCard>[0]> = {}) {
  return renderWithI18n(
    <SettlementCard result={DEBT} names={NAMES} settled={false} month="2026-10-01" {...props} />,
  );
}

beforeEach(() => {
  markCoupleSettlement.mockReset();
  undoCoupleSettlement.mockReset();
});

describe("SettlementCard pendente", () => {
  it("mostra quem deve quanto a quem, a origem e o botão, sem a fórmula", () => {
    renderCard();
    expect(screen.getByRole("heading", { name: "Acerto entre vocês" })).toBeInTheDocument();
    expect(screen.getByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument();
    expect(screen.getByText("Bruno gastou R$ 1.300,00 além da sua parte")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar como acertado" })).toBeInTheDocument();
    // Sem fórmula: nada de "×", "%" ou sinais de conta
    const card = screen.getByRole("heading", { name: "Acerto entre vocês" }).closest("section") as HTMLElement;
    expect(card.textContent).not.toMatch(/[×*=]|%/);
  });

  it("com os dois acima da parte mostra as duas origens e a diferença, com um único botão", () => {
    const result = computeCoupleSettlement(
      { userId: "a", firstName: "Ana", percent: 60, limitCents: 180_000, spentCents: 215_000 },
      { userId: "b", firstName: "Bruno", percent: 40, limitCents: 120_000, spentCents: 250_000 },
    );
    renderCard({ result });
    expect(screen.getByText("Ana deve R$ 640,00 a Bruno")).toBeInTheDocument();
    expect(screen.getByText("Bruno gastou R$ 1.300,00 além da sua parte")).toBeInTheDocument();
    expect(screen.getByText("Ana gastou R$ 350,00 além da sua parte")).toBeInTheDocument();
    expect(screen.getByText("Diferença entre os dois valores: R$ 640,00")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Marcar como acertado" })).toHaveLength(1);
  });

  it("sem acerto: 'Sem acerto este mês' e nenhum botão", () => {
    renderCard({ result: { kind: "none" } });
    expect(screen.getByText("Sem acerto este mês")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("acerto zerado: 'Acerto zerado' e nenhum botão", () => {
    const result = computeCoupleSettlement(
      { userId: "a", firstName: "Ana", percent: 50, limitCents: 10_000, spentCents: 11_000 },
      { userId: "b", firstName: "Bruno", percent: 50, limitCents: 10_000, spentCents: 11_000 },
    );
    renderCard({ result });
    expect(screen.getByText("Acerto zerado")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("SettlementCard acertado", () => {
  it("fica discreto: 'Dívida acertada', quem pagou e 'Desfazer', sem quem marcou nem quando", () => {
    renderCard({ settled: true });
    expect(screen.getByText("Dívida acertada")).toBeInTheDocument();
    expect(screen.getByText("Ana pagou R$ 780,00 a Bruno")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar como acertado" })).not.toBeInTheDocument();
    expect(screen.queryByText(/marcou|marcado por|às /i)).not.toBeInTheDocument();
  });

  it("marcar chama a action com o mês e troca o estado", async () => {
    markCoupleSettlement.mockResolvedValue({ ok: true, data: undefined });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: "Marcar como acertado" }));
    expect(markCoupleSettlement).toHaveBeenCalledWith({ month: "2026-10-01" });
    expect(await screen.findByText("Ana pagou R$ 780,00 a Bruno")).toBeInTheDocument();
  });

  it("desfazer chama a action e volta ao estado pendente", async () => {
    undoCoupleSettlement.mockResolvedValue({ ok: true, data: undefined });
    renderCard({ settled: true });
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(undoCoupleSettlement).toHaveBeenCalledWith({ month: "2026-10-01" });
    expect(await screen.findByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument();
  });

  it("em erro, volta ao estado anterior e mostra a mensagem", async () => {
    markCoupleSettlement.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: "Marcar como acertado" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação.");
    await waitFor(() => expect(screen.getByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Marcar como acertado" })).toBeEnabled();
  });

  it("acompanha o estado que o servidor manda ao recarregar", () => {
    const { rerender } = renderCard();
    expect(screen.getByText("Ana deve R$ 780,00 a Bruno")).toBeInTheDocument();
    rerender(<SettlementCard result={DEBT} names={NAMES} settled month="2026-10-01" />);
    expect(screen.getByText("Ana pagou R$ 780,00 a Bruno")).toBeInTheDocument();
  });
});
