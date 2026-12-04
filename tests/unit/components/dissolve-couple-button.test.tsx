import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));
const dissolveCouple = vi.fn();
vi.mock("@/features/couple-settings/actions", () => ({
  dissolveCouple: () => dissolveCouple(),
  saveCoupleSplit: vi.fn(),
}));

import { ToastProvider } from "@/components/toast";
import { DissolveCoupleButton } from "@/features/couple-settings/components/dissolve-couple-button";
import { renderWithI18n } from "../../setup/i18n";

// Desfazer parceria (feature 020, US4: FR-011 a FR-013)
function renderButton() {
  return renderWithI18n(
    <ToastProvider>
      <DissolveCoupleButton partnerFirstName="Bruno" />
    </ToastProvider>,
  );
}

describe("DissolveCoupleButton", () => {
  beforeEach(() => {
    refresh.mockReset();
    dissolveCouple.mockReset();
    dissolveCouple.mockResolvedValue({ ok: true, data: undefined });
  });

  it("é um botão destrutivo com texto e ícone", () => {
    renderButton();
    const button = screen.getByRole("button", { name: "Desfazer parceria" });
    expect(button).toHaveAttribute("data-variant", "destructive");
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).toHaveClass("min-h-11");
  });

  it("abre o alerta com o nome do parceiro e o foco em Cancelar", async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Desfazer parceria" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Desfazer parceria?" });
    expect(dialog).toHaveTextContent("Você e Bruno deixarão de ver o planejamento");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it.each([
    ["Cancelar", async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole("button", { name: "Cancelar" }))],
    ["Esc", async (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
  ])("%s fecha o alerta sem desfazer", async (_label, cancel) => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Desfazer parceria" }));
    await screen.findByRole("alertdialog");
    await cancel(user);

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(dissolveCouple).not.toHaveBeenCalled();
  });

  it("confirmar desfaz, fecha o alerta, avisa e atualiza a página", async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Desfazer parceria" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      [...dialog.querySelectorAll("button")].find((button) => button.textContent === "Desfazer parceria")!,
    );

    expect(dissolveCouple).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(await screen.findByText("Parceria desfeita.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("em erro fecha o alerta e mostra o aviso de erro", async () => {
    dissolveCouple.mockResolvedValue({ ok: false, error: { code: "UNKNOWN" } });
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Desfazer parceria" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      [...dialog.querySelectorAll("button")].find((button) => button.textContent === "Desfazer parceria")!,
    );

    expect(await screen.findByText("Não foi possível desfazer a parceria. Tente de novo.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(refresh).not.toHaveBeenCalled();
  });
});
