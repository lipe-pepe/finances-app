import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithI18n } from "../../setup/i18n";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const confirmPersonalPlanning = vi.fn();
vi.mock("@/features/personal-planning/actions", () => ({
  confirmPersonalPlanning: (...args: unknown[]) => confirmPersonalPlanning(...args),
}));

import { ConfirmPersonalPlanningButton } from "@/features/planning/components/confirm-personal-planning-button";

// Botão "Confirmar planejamento individual" da página Planejamento (feature 015, US-FR-004a)

describe("ConfirmPersonalPlanningButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("chama a action com o mês", async () => {
    confirmPersonalPlanning.mockResolvedValue({ ok: true, data: { month: "2026-11-01" } });
    renderWithI18n(<ConfirmPersonalPlanningButton month="2026-11-01" />);
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento individual" }));
    expect(confirmPersonalPlanning).toHaveBeenCalledWith({ month: "2026-11-01" });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("fica em carregamento e não aceita um segundo toque", async () => {
    let resolve: (value: unknown) => void = () => {};
    confirmPersonalPlanning.mockReturnValue(new Promise((r) => (resolve = r)));
    renderWithI18n(<ConfirmPersonalPlanningButton month="2026-11-01" />);
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento individual" }));
    const busy = screen.getByRole("button", { name: "Confirmando…" });
    expect(busy).toBeDisabled();
    await userEvent.click(busy);
    expect(confirmPersonalPlanning).toHaveBeenCalledTimes(1);
    resolve({ ok: true, data: { month: "2026-11-01" } });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("mostra a mensagem de INCOME_REQUIRED e volta a aceitar o toque", async () => {
    confirmPersonalPlanning.mockResolvedValue({ ok: false, error: { code: "INCOME_REQUIRED" } });
    renderWithI18n(<ConfirmPersonalPlanningButton month="2026-11-01" />);
    await userEvent.click(screen.getByRole("button", { name: "Confirmar planejamento individual" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Registre ao menos uma fonte de renda para continuar.",
    );
    expect(screen.getByRole("button", { name: "Confirmar planejamento individual" })).toBeEnabled();
    expect(refresh).not.toHaveBeenCalled();
  });
});
